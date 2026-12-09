export default async function handler(req, res) {
  const allowedOrigin = process.env.ALLOWED_ORIGIN;
  const origin = req.headers.origin;
  if (allowedOrigin && origin !== allowedOrigin) {
    return res.status(403).json({ ok: false, error: 'Origin not allowed' });
  }
  if (origin) {
    res.setHeader('Access-Control-Allow-Origin', allowedOrigin || origin);
    res.setHeader('Vary', 'Origin');
  }
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).json({ ok: false, error: 'Method not allowed' });

  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chatId) return res.status(500).json({ ok: false, error: 'Telegram is not configured' });

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
    const name = String(body.name || '').trim().slice(0, 100);
    const phone = String(body.phone || '').trim().slice(0, 50);
    const service = String(body.service || 'Не указано').trim().slice(0, 100);
    const comment = String(body.comment || '').trim().slice(0, 500);
    if (!name || !phone) return res.status(400).json({ ok: false, error: 'Укажите имя и телефон' });

    const safe = (s) => s.replace(/[&<>]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));
    const message = [
      '🩺 <b>Новая заявка с сайта МедЛайн</b>',
      `👤 Имя: ${safe(name)}`,
      `📞 Телефон: ${safe(phone)}`,
      `🏥 Направление: ${safe(service)}`,
      comment ? `💬 Комментарий: ${safe(comment)}` : ''
    ].filter(Boolean).join('\n');

    const tg = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: chatId, text: message, parse_mode: 'HTML' })
    });
    const result = await tg.json();
    if (!tg.ok || !result.ok) {
      console.error('Telegram API error:', result);
      return res.status(502).json({ ok: false, error: 'Не удалось отправить заявку в Telegram' });
    }
    return res.status(200).json({ ok: true });
  } catch (error) {
    console.error(error);
    return res.status(400).json({ ok: false, error: 'Некорректные данные заявки' });
  }
}
