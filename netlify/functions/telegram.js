const escapeHtml = (value) =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

export default async (req, context) => {
  if (req.method !== "POST") {
    return new Response("Method not allowed", { status: 405 });
  }

  try {
    const data = await req.json();
    const { name, phone, instagram, novaPoshta, comment, itemName } = data;

    const botToken = process.env.TELEGRAM_BOT_TOKEN;
    const chatId = process.env.TELEGRAM_CHAT_ID;

    if (!botToken || !chatId) {
      return new Response("Missing Telegram configuration", { status: 500 });
    }

    const formattedInstagram = instagram
      ? (instagram.startsWith('@') ? instagram : `@${instagram}`)
      : 'Не вказано';

    const text = `🛍 <b>Нове замовлення мерчу!</b>\n\n` +
                 `📦 <b>Товар:</b> ${escapeHtml(itemName)}\n` +
                 `👤 <b>Ім'я та прізвище:</b> ${escapeHtml(name)}\n` +
                 `📞 <b>Телефон:</b> ${escapeHtml(phone)}\n` +
                 `📸 <b>Instagram:</b> ${escapeHtml(formattedInstagram)}\n` +
                 `📮 <b>Нова Пошта:</b> ${escapeHtml(novaPoshta || 'Не вказано')}\n` +
                 `💬 <b>Коментар:</b>\n${escapeHtml(comment || 'Не вказано')}`;

    const response = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        chat_id: chatId,
        text: text,
        parse_mode: "HTML",
      }),
    });

    if (!response.ok) {
      throw new Error(`Telegram API Error: ${await response.text()}`);
    }

    return new Response(JSON.stringify({ success: true }), {
      status: 200,
      headers: { "Content-Type": "application/json" }
    });
  } catch (error) {
    console.error("Error sending message to Telegram:", error);
    return new Response(JSON.stringify({ error: "Internal Server Error" }), {
      status: 500,
      headers: { "Content-Type": "application/json" }
    });
  }
};
