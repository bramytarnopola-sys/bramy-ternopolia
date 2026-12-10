import { decodeLiqPayData, verifyLiqPaySignature } from './_lib/liqpay';
import { getSanityServerClient } from './_lib/sanityServer';

interface OrderDoc {
  _id: string;
  orderId: string;
  status: 'pending' | 'paid' | 'failed' | 'shipped';
  itemTitle?: string;
  amount: number;
  customerName?: string;
  phone?: string;
  instagram?: string;
  novaPoshta?: string;
  comment?: string;
}

const JSON_HEADERS = { 'Content-Type': 'application/json' } as const;

function jsonResponse(body: unknown, status: number): Response {
  return new Response(JSON.stringify(body), { status, headers: JSON_HEADERS });
}

function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

async function sendPaidOrderToTelegram(order: OrderDoc, isSandbox: boolean): Promise<void> {
  const botToken = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;

  if (!botToken || !chatId) {
    throw new Error('Missing TELEGRAM_BOT_TOKEN or TELEGRAM_CHAT_ID');
  }

  const sandboxPrefix = isSandbox ? '🧪 <b>[ТЕСТ SANDBOX]</b>\n' : '';
  const text =
    `${sandboxPrefix}✅ <b>ОПЛАЧЕНО — Нове замовлення мерчу!</b>\n\n` +
    `🧾 <b>Замовлення:</b> <code>${escapeHtml(order.orderId)}</code>\n` +
    `💰 <b>Благодійний внесок:</b> ${escapeHtml(order.amount)} грн\n` +
    `📦 <b>Товар:</b> ${escapeHtml(order.itemTitle || 'Не вказано')}\n` +
    `👤 <b>Ім'я та прізвище:</b> ${escapeHtml(order.customerName || 'Не вказано')}\n` +
    `📞 <b>Телефон:</b> ${escapeHtml(order.phone || 'Не вказано')}\n` +
    `📸 <b>Instagram:</b> ${escapeHtml(order.instagram || 'Не вказано')}\n` +
    `📮 <b>Нова Пошта:</b> ${escapeHtml(order.novaPoshta || 'Не вказано')}\n` +
    `💬 <b>Коментар:</b>\n${escapeHtml(order.comment || 'Не вказано')}`;

  const response = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      chat_id: chatId,
      text,
      parse_mode: 'HTML',
    }),
  });

  if (!response.ok) {
    throw new Error(`Telegram API Error: ${await response.text()}`);
  }
}

export default async (req: Request): Promise<Response> => {
  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed' }, 405);
  }

  const privateKey = process.env.LIQPAY_PRIVATE_KEY;
  if (!privateKey) {
    return jsonResponse({ error: 'Missing LIQPAY_PRIVATE_KEY' }, 500);
  }

  // LiqPay надсилає callback у форматі application/x-www-form-urlencoded (data та signature)
  const rawBody = await req.text();
  const params = new URLSearchParams(rawBody);
  const data = params.get('data');
  const signature = params.get('signature');

  if (!data || !signature) {
    return jsonResponse({ error: 'Missing data or signature' }, 400);
  }

  if (!verifyLiqPaySignature(data, signature, privateKey)) {
    console.warn('Rejected LiqPay webhook with invalid signature');
    return jsonResponse({ error: 'Invalid signature' }, 400);
  }

  let payload;
  try {
    payload = decodeLiqPayData(data);
  } catch {
    return jsonResponse({ error: 'Invalid encoded data payload' }, 400);
  }

  if (!payload.order_id) {
    return jsonResponse({ error: 'Missing order_id in payload' }, 400);
  }

  try {
    const sanity = getSanityServerClient();

    const order = await sanity.fetch<OrderDoc | null>(
      `*[_type == "order" && orderId == $orderId][0]{
        _id,
        orderId,
        status,
        itemTitle,
        amount,
        customerName,
        phone,
        instagram,
        novaPoshta,
        comment
      }`,
      { orderId: payload.order_id },
    );

    if (!order) {
      return jsonResponse({ error: 'Order not found' }, 404);
    }

    // Захист від дублів (ідемпотентність): якщо LiqPay надіслав повторний вебхук
    if (order.status === 'paid' || order.status === 'shipped') {
      return jsonResponse({ ok: true, duplicate: true }, 200);
    }

    const isSandboxAllowed = process.env.LIQPAY_SANDBOX === 'true';
    const isSuccessStatus =
      payload.status === 'success' || (isSandboxAllowed && payload.status === 'sandbox');

    if (isSuccessStatus) {
      if (Number(payload.amount) !== order.amount || payload.currency !== 'UAH') {
        console.error('Payment amount or currency mismatch:', {
          expectedAmount: order.amount,
          receivedAmount: payload.amount,
          currency: payload.currency,
        });
        return jsonResponse({ error: 'Amount or currency mismatch' }, 400);
      }

      await sanity
        .patch(order._id)
        .set({
          status: 'paid',
          liqpayPaymentId: payload.payment_id ? String(payload.payment_id) : '',
          paidAt: new Date().toISOString(),
        })
        .commit();

      await sendPaidOrderToTelegram(order, payload.status === 'sandbox');

      return jsonResponse({ ok: true, status: 'paid' }, 200);
    }

    const failedStatuses = new Set(['failure', 'error', 'reversed']);
    if (failedStatuses.has(payload.status) && order.status === 'pending') {
      await sanity.patch(order._id).set({ status: 'failed' }).commit();
      return jsonResponse({ ok: true, status: 'failed' }, 200);
    }

    // Проміжні статуси (processing, 3ds_verify, wait_accept тощо)
    return jsonResponse({ ok: true, status: payload.status }, 200);
  } catch (error) {
    console.error('Error processing LiqPay webhook:', error);
    return jsonResponse({ error: 'Internal Server Error' }, 500);
  }
};
