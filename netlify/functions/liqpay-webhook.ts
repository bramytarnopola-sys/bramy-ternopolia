import { decodeLiqPayData, verifyLiqPaySignature } from './_lib/liqpay';
import { getSanityServerClient } from './_lib/sanityServer';
import { updateOrderTelegramMessage } from './_lib/telegram';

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
  telegramMessageId?: number;
}

const JSON_HEADERS = { 'Content-Type': 'application/json' } as const;

function jsonResponse(body: unknown, status: number): Response {
  return new Response(JSON.stringify(body), { status, headers: JSON_HEADERS });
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
        comment,
        telegramMessageId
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

      await updateOrderTelegramMessage(
        order.telegramMessageId,
        order,
        'paid',
        payload.status === 'sandbox',
      );

      return jsonResponse({ ok: true, status: 'paid' }, 200);
    }

    const failedStatuses = new Set(['failure', 'error', 'reversed']);
    if (failedStatuses.has(payload.status) && order.status === 'pending') {
      await sanity.patch(order._id).set({ status: 'failed' }).commit();

      try {
        await updateOrderTelegramMessage(
          order.telegramMessageId,
          order,
          'failed',
          payload.status === 'sandbox',
        );
      } catch (tgError) {
        console.error('Failed to update Telegram message on failed payment:', tgError);
      }

      return jsonResponse({ ok: true, status: 'failed' }, 200);
    }

    // Проміжні статуси (processing, 3ds_verify, wait_accept тощо)
    return jsonResponse({ ok: true, status: payload.status }, 200);
  } catch (error) {
    console.error('Error processing LiqPay webhook:', error);
    return jsonResponse({ error: 'Internal Server Error' }, 500);
  }
};
