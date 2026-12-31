// Contact form backend (Vercel serverless function). Env: GMAIL_USER, GMAIL_APP_PASSWORD, CONTACT_TO (optional)
const nodemailer = require('nodemailer');
const hits = new Map(); // best-effort rate limit, per running instance

module.exports = async (req, res) => {
  const send = (code, success, message) => res.status(code).json({ success, message });
  if (req.method !== 'POST') return send(405, false, 'Method not allowed');
  const origin = req.headers.origin;
  if (origin && new URL(origin === 'null' ? 'http://invalid' : origin).host !== req.headers.host) return send(403, false, 'Forbidden');

  const body = req.body && typeof req.body === 'object' ? req.body : {};
  const get = (k, max) => String([].concat(body[k] || '').join(', ')).trim().slice(0, max);
  if (get('_honey', 100)) return send(200, true, 'OK');

  const name = get('name', 80).replace(/[\r\n]+/g, ' '), email = get('email', 120), message = get('message', 600);
  if (name.length < 2 || !/^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]{2,}$/.test(email) || message.length < 10) return send(400, false, 'Invalid input');

  const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0], now = Date.now();
  const recent = (hits.get(ip) || []).filter(t => now - t < 600000);
  if (recent.length >= 5) return send(429, false, 'Too many messages. Try again later.');
  hits.set(ip, [...recent, now]);

  const { GMAIL_USER, GMAIL_APP_PASSWORD, CONTACT_TO } = process.env;
  if (!GMAIL_USER || !GMAIL_APP_PASSWORD) return send(500, false, 'Mail is not configured');
  try {
    await nodemailer.createTransport({ service: 'gmail', auth: { user: GMAIL_USER, pass: GMAIL_APP_PASSWORD } }).sendMail({
      from: `"Portfolio form" <${GMAIL_USER}>`,
      to: CONTACT_TO || GMAIL_USER,
      replyTo: email,
      subject: `New portfolio inquiry from ${name}`,
      text: `Name: ${name}\nEmail: ${email}\nCompany: ${get('company', 120) || '-'}\nLooking for: ${get('looking_for', 300) || get('service', 300) || '-'}\nBudget: ${get('budget', 40) || '-'}\n\n${message}`,
    });
    return send(200, true, 'Sent');
  } catch (e) {
    console.error('mail failed:', e.message);
    return send(502, false, 'Could not send');
  }
};
