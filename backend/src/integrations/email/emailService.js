import nodemailer from 'nodemailer';
import env from '../../config/env.js';

export const isEmailConfigured = () =>
  Boolean(env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASS);

export const sendEmail = async ({ to, subject, html, text }) => {
  if (!isEmailConfigured()) {
    return {
      sent: false,
      status: 'awaiting_credentials',
      message: 'SMTP email credentials are not configured.'
    };
  }

  const transporter = nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    secure: env.SMTP_SECURE,
    auth: {
      user: env.SMTP_USER,
      pass: env.SMTP_PASS
    }
  });

  const info = await transporter.sendMail({
    from: env.SMTP_FROM,
    to,
    subject,
    text,
    html
  });

  return {
    sent: true,
    status: 'sent',
    messageId: info.messageId
  };
};
