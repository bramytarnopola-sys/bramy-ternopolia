export type OrderTelegramStatus = 'pending' | 'paid' | 'failed';

export interface OrderTelegramData {
  orderId: string;
  amount: number;
  itemTitle?: string;
  customerName?: string;
  phone?: string;
  instagram?: string;
  novaPoshta?: string;
  comment?: string;
}

interface TelegramSendResponse {
  ok: boolean;
  result?: {
    message_id?: number;
  };
}

function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function getTelegramConfig(): { botToken: string; chatId: string } {
  const botToken = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;

  if (!botToken || !chatId) {
    throw new Error('Missing TELEGRAM_BOT_TOKEN or TELEGRAM_CHAT_ID');
  }

  return { botToken, chatId };
}

export function formatOrderTelegramText(
  order: OrderTelegramData,
  status: OrderTelegramStatus,
  isSandbox: boolean,
): string {
  const sandboxPrefix = isSandbox ? '🧪 <b>[ТЕСТ SANDBOX]</b>\n' : '';

  const headerByStatus: Record<OrderTelegramStatus, string> = {
    pending: '⏳ <b>НЕ ОПЛАЧЕНО — Нове замовлення мерчу</b>',
    paid: '✅ <b>ОПЛАЧЕНО — Замовлення мерчу!</b>',
    failed: '❌ <b>ПОМИЛКА ОПЛАТИ — Замовлення мерчу</b>',
  };

  return (
    `${sandboxPrefix}${headerByStatus[status]}\n\n` +
    `🧾 <b>Номер:</b> <code>${escapeHtml(order.orderId)}</code>\n` +
    `💰 <b>Благодійний внесок:</b> ${escapeHtml(order.amount)} грн\n` +
    `📦 <b>Товар:</b> ${escapeHtml(order.itemTitle || 'Не вказано')}\n` +
    `👤 <b>Ім'я та прізвище:</b> ${escapeHtml(order.customerName || 'Не вказано')}\n` +
    `📞 <b>Телефон:</b> ${escapeHtml(order.phone || 'Не вказано')}\n` +
    `📸 <b>Instagram:</b> ${escapeHtml(order.instagram || 'Не вказано')}\n` +
    `📮 <b>Нова Пошта:</b> ${escapeHtml(order.novaPoshta || 'Не вказано')}\n` +
    `💬 <b>Коментар:</b>\n${escapeHtml(order.comment || 'Не вказано')}`
  );
}

export async function sendOrderTelegramMessage(
  order: OrderTelegramData,
  status: OrderTelegramStatus,
  isSandbox: boolean,
): Promise<number | null> {
  const { botToken, chatId } = getTelegramConfig();
  const text = formatOrderTelegramText(order, status, isSandbox);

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
    throw new Error(`Telegram sendMessage Error: ${await response.text()}`);
  }

  const payload = (await response.json()) as TelegramSendResponse;
  return typeof payload.result?.message_id === 'number' ? payload.result.message_id : null;
}

export async function updateOrderTelegramMessage(
  messageId: number | undefined,
  order: OrderTelegramData,
  status: OrderTelegramStatus,
  isSandbox: boolean,
): Promise<void> {
  if (!messageId) {
    if (status === 'paid') {
      await sendOrderTelegramMessage(order, status, isSandbox);
    }
    return;
  }

  const { botToken, chatId } = getTelegramConfig();
  const text = formatOrderTelegramText(order, status, isSandbox);

  const editRes = await fetch(`https://api.telegram.org/bot${botToken}/editMessageText`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      chat_id: chatId,
      message_id: messageId,
      text,
      parse_mode: 'HTML',
    }),
  });

  if (!editRes.ok) {
    const errText = await editRes.text();
    console.warn('Telegram editMessageText failed, falling back to sendMessage:', errText);
    if (status === 'paid') {
      await sendOrderTelegramMessage(order, status, isSandbox);
    }
    return;
  }

  // Надсилаємо короткий reply при успішній оплаті, щоб у чаті спрацювало пуш-сповіщення
  if (status === 'paid') {
    const sandboxPrefix = isSandbox ? '🧪 [ТЕСТ] ' : '';
    const replyText = `${sandboxPrefix}✅ <b>Оплачено!</b> Внесок <code>${escapeHtml(order.orderId)}</code> (${escapeHtml(order.amount)} грн) підтверджено банком.`;

    const replyRes = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text: replyText,
        parse_mode: 'HTML',
        reply_parameters: {
          message_id: messageId,
          allow_sending_without_reply: true,
        },
      }),
    });

    if (!replyRes.ok) {
      console.warn('Telegram reply notification failed:', await replyRes.text());
    }
  }
}
