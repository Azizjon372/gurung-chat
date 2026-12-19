const nodemailer = require("nodemailer");

let transporter = null;
let transporterKey = "";

function getTransporter() {
  const user = (process.env.GMAIL_USER || "").trim();
  const pass = (process.env.GMAIL_APP_PASSWORD || "").replace(/\s+/g, "");

  if (!user || !pass) {
    throw new Error(
      "Email yuborish sozlanmagan. GMAIL_USER va GMAIL_APP_PASSWORD ni qo'shing."
    );
  }

  const key = `${user}:${pass}`;
  if (!transporter || transporterKey !== key) {
    transporter = nodemailer.createTransport({
      service: "gmail",
      auth: { user, pass },
    });
    transporterKey = key;
  }

  return transporter;
}

async function sendLoginCodeEmail(email, code) {
  const user = (process.env.GMAIL_USER || "").trim();
  const mailer = getTransporter();

  await mailer.sendMail({
    from: `"Gurung Chat" <${user}>`,
    to: email,
    subject: `Gurung Chat kirish kodi: ${code}`,
    text: `Sizning Gurung Chat kirish kodingiz: ${code}\n\nKod 10 daqiqa amal qiladi.\nAgar bu siz bo'lmasangiz, xatni e'tiborsiz qoldiring.`,
    html: `
      <div style="font-family:Arial,sans-serif;max-width:480px;margin:0 auto;padding:24px;border:1px solid #e5e7eb;border-radius:12px">
        <h2 style="margin:0 0 12px;font-size:18px;color:#111827">Gurung Chat</h2>
        <p style="margin:0 0 16px;color:#374151;font-size:14px">Kirish uchun kodingiz:</p>
        <div style="font-size:32px;font-weight:700;letter-spacing:8px;color:#4f46e5;margin:0 0 16px">${code}</div>
        <p style="margin:0;color:#6b7280;font-size:12px">Kod 10 daqiqa amal qiladi.<br>Agar bu siz bo'lmasangiz, xatni e'tiborsiz qoldiring.</p>
      </div>
    `,
  });
}

module.exports = { sendLoginCodeEmail };
