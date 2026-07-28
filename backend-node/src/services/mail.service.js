const nodemailer = require('nodemailer');
const { smtpHost, smtpPort, smtpUser, smtpPass, smtpFrom, appUrl } = require('../config/env');

let transporter = null;

function getTransporter() {
  if (!smtpHost) return null;
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: smtpHost,
      port: smtpPort,
      secure: smtpPort === 465,
      auth: smtpUser ? { user: smtpUser, pass: smtpPass } : undefined,
    });
  }
  return transporter;
}

async function sendWelcomeEmail({ to, fullName, companyName, tempPassword }) {
  const loginUrl = appUrl ? `${appUrl}/login` : 'the Carbon Clarity login page';
  const subject = 'Your Carbon Clarity account is ready';
  const text = `Hi ${fullName},

An account has been created for ${companyName} on Carbon Clarity.

Email: ${to}
Temporary password: ${tempPassword}

Log in at ${loginUrl} — you'll be asked to set a new password on your first login.`;

  const client = getTransporter();
  if (!client) {
    console.warn(
      `[mail] SMTP not configured — would have sent welcome email to ${to}:\n${text}`
    );
    return { sent: false };
  }

  try {
    await client.sendMail({ from: smtpFrom, to, subject, text });
    return { sent: true };
  } catch (err) {
    console.error(`[mail] Failed to send welcome email to ${to}:`, err.message);
    return { sent: false };
  }
}

module.exports = { sendWelcomeEmail };
