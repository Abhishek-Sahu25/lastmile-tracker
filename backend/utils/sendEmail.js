const nodemailer = require('nodemailer');

let transporter;

const getTransporter = () => {
  if (transporter) return transporter;

  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT) || 587,
    secure: Number(process.env.SMTP_PORT) === 465, // true for port 465, false for 587/others
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });

  return transporter;
};

/**
 * Sends an email. Fails soft (logs error, doesn't throw) so a notification
 * failure never blocks the underlying order/status operation from succeeding -
 * losing an email is far less bad than losing a status update.
 */
const sendEmail = async ({ to, subject, html }) => {
  if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
    console.warn('[sendEmail] SMTP not configured in .env - skipping email send. Set SMTP_USER/SMTP_PASS to enable.');
    return;
  }

  try {
    await getTransporter().sendMail({
      from: process.env.EMAIL_FROM || process.env.SMTP_USER,
      to,
      subject,
      html,
    });
    console.log(`[sendEmail] Sent "${subject}" to ${to}`);
  } catch (err) {
    console.error(`[sendEmail] Failed to send to ${to}:`, err.message);
  }
};

module.exports = { sendEmail };