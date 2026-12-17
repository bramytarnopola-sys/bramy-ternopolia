import { randomUUID } from 'node:crypto';
import {
  LIQPAY_CHECKOUT_URL,
  encodeLiqPayData,
  signLiqPayData,
  type LiqPayCheckoutParams,
} from './_lib/liqpay';
import { getSanityServerClient } from './_lib/sanityServer';
import { sendOrderTelegramMessage } from './_lib/telegram';

interface CreatePaymentRequestBody {
  itemId?: unknown;
  name?: unknown;
  phone?: unknown;
  instagram?: unknown;
  novaPoshta?: unknown;
  comment?: unknown;
}

interface MerchItemDoc {
  _id: string;
  title: string;
  price: number;
}

const JSON_HEADERS = { 'Content-Type': 'application/json' } as const;

function jsonResponse(body: unknown, status: number): Response {
  return new Response(JSON.stringify(body), { status, headers: JSON_HEADERS });
}

function readRequiredString(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function readOptionalString(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

export default async (req: Request): Promise<Response> => {
  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed' }, 405);
  }

  const publicKey = process.env.LIQPAY_PUBLIC_KEY;
  const privateKey = process.env.LIQPAY_PRIVATE_KEY;

  if (!publicKey || !privateKey) {
    return jsonResponse({ error: 'Missing LiqPay configuration' }, 500);
  }

  let body: CreatePaymentRequestBody;
  try {
    body = (await req.json()) as CreatePaymentRequestBody;
  } catch {
    return jsonResponse({ error: 'Invalid JSON body' }, 400);
  }

  const itemId = readRequiredString(body.itemId);
  const name = readRequiredString(body.name);
  const phone = readRequiredString(body.phone);
  const instagram = readRequiredString(body.instagram);
  const novaPoshta = readRequiredString(body.novaPoshta);
  const comment = readOptionalString(body.comment);

  if (!itemId || !name || !phone || !instagram || !novaPoshta) {
    return jsonResponse({ error: 'Missing required order fields' }, 400);
  }

  try {
    const sanity = getSanityServerClient();

    // 1. Беремо реальну ціну напряму з бази Sanity (захист від підміни суми у браузері)
    const item = await sanity.fetch<MerchItemDoc | null>(
      `*[_type == "merchItem" && _id == $id][0]{ _id, title, price }`,
      { id: itemId },
    );

    if (!item) {
      return jsonResponse({ error: 'Merch item not found' }, 404);
    }

    if (typeof item.price !== 'number' || !Number.isFinite(item.price) || item.price <= 0) {
      return jsonResponse({ error: 'Merch item has invalid price' }, 400);
    }

    // 2. Генеруємо унікальний номер і надсилаємо повідомлення «НЕ ОПЛАЧЕНО» в Telegram (не блокує перехід на оплату)
    const orderId = `BT-${randomUUID().slice(0, 8).toUpperCase()}`;
    const formattedInstagram = instagram.startsWith('@') ? instagram : `@${instagram}`;
    const isSandbox = process.env.LIQPAY_SANDBOX === 'true';

    let telegramMessageId: number | null = null;
    try {
      telegramMessageId = await sendOrderTelegramMessage(
        {
          orderId,
          amount: item.price,
          itemTitle: item.title,
          customerName: name,
          phone,
          instagram: formattedInstagram,
          novaPoshta,
          comment,
        },
        'pending',
        isSandbox,
      );
    } catch (tgError) {
      console.error('Non-blocking Telegram pending notification error:', tgError);
    }

    // 3. Зберігаємо чернетку замовлення в Sanity
    await sanity.create({
      _type: 'order',
      orderId,
      status: 'pending',
      item: {
        _type: 'reference',
        _ref: item._id,
      },
      itemTitle: item.title,
      amount: item.price,
      customerName: name,
      phone,
      instagram: formattedInstagram,
      novaPoshta,
      comment,
      ...(telegramMessageId !== null ? { telegramMessageId } : {}),
    });

    // 4. Формуємо підписаний пакет даних для переходу на сторінку LiqPay (без слова «Замовлення» у призначенні)
    const siteUrl = (process.env.SITE_URL || new URL(req.url).origin).replace(/\/+$/, '');
    const baseDescription =
      process.env.LIQPAY_DESCRIPTION?.trim() ||
      'Благодійний внесок на статутну діяльність ГО «Брами Тернополя»';

    const liqpayParams: LiqPayCheckoutParams = {
      version: 3,
      public_key: publicKey,
      action: 'pay',
      amount: item.price,
      currency: 'UAH',
      description: `${baseDescription} (${orderId})`,
      order_id: orderId,
      result_url: `${siteUrl}/?payment=success&order=${encodeURIComponent(orderId)}`,
      server_url: `${siteUrl}/.netlify/functions/liqpay-webhook`,
      language: 'uk',
    };

    if (isSandbox) {
      liqpayParams.sandbox = 1;
    }

    const data = encodeLiqPayData(liqpayParams);
    const signature = signLiqPayData(data, privateKey);

    return jsonResponse(
      {
        orderId,
        data,
        signature,
        checkoutUrl: LIQPAY_CHECKOUT_URL,
      },
      200,
    );
  } catch (error) {
    console.error('Error creating LiqPay payment:', error);
    return jsonResponse({ error: 'Internal Server Error' }, 500);
  }
};
