import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(5000),
  CLIENT_URL: z.string().default('http://localhost:5173'),
  MONGODB_URI: z.string().default('mongodb://127.0.0.1:27017/aadhi_aanandha_palace'),
  JWT_ACCESS_SECRET: z.string().min(16).default('dev_only_access_secret_change_in_production_64chars'),
  JWT_REFRESH_SECRET: z.string().min(16).default('dev_only_refresh_secret_change_in_production_64chars'),
  JWT_ACCESS_EXPIRES_IN: z.string().default('15m'),
  JWT_REFRESH_EXPIRES_IN: z.string().default('7d'),
  COOKIE_SECURE: z
    .string()
    .optional()
    .transform((v) => v === 'true'),
  COOKIE_DOMAIN: z.string().optional().default(''),
  BOOKING_HOLD_MINUTES: z.coerce.number().int().min(5).max(120).default(15),
  TIMEZONE: z.string().default('Asia/Kolkata'),
  ADMIN_INIT_KEY: z.string().optional().default(''),

  // Razorpay
  RAZORPAY_KEY_ID: z.string().optional().default(''),
  RAZORPAY_KEY_SECRET: z.string().optional().default(''),
  RAZORPAY_WEBHOOK_SECRET: z.string().optional().default(''),

  // Meta WhatsApp Cloud API
  WHATSAPP_API_VERSION: z.string().default('v21.0'),
  WHATSAPP_PHONE_NUMBER_ID: z.string().optional().default(''),
  WHATSAPP_BUSINESS_ACCOUNT_ID: z.string().optional().default(''),
  WHATSAPP_ACCESS_TOKEN: z.string().optional().default(''),
  WHATSAPP_WEBHOOK_VERIFY_TOKEN: z.string().optional().default(''),
  META_APP_SECRET: z.string().optional().default(''),
  WHATSAPP_TEMPLATE_BOOKING_CONFIRM: z.string().default('booking_confirmation'),
  WHATSAPP_TEMPLATE_PAYMENT_CONFIRM: z.string().default('payment_confirmation'),
  WHATSAPP_TEMPLATE_BOOKING_CANCEL: z.string().default('booking_cancellation'),
  WHATSAPP_TEMPLATE_REFUND_STATUS: z.string().default('refund_status'),
  WHATSAPP_TEMPLATE_CHECKIN_REMINDER: z.string().default('checkin_reminder'),
  WHATSAPP_TEMPLATE_CHECKOUT_REMINDER: z.string().default('checkout_reminder'),
  WHATSAPP_TEMPLATE_LANGUAGE: z.string().default('en'),

  // Cloudinary
  CLOUDINARY_CLOUD_NAME: z.string().optional().default(''),
  CLOUDINARY_API_KEY: z.string().optional().default(''),
  CLOUDINARY_API_SECRET: z.string().optional().default(''),

  // SMTP
  SMTP_HOST: z.string().optional().default(''),
  SMTP_PORT: z.coerce.number().int().default(587),
  SMTP_SECURE: z
    .string()
    .optional()
    .transform((v) => v === 'true'),
  SMTP_USER: z.string().optional().default(''),
  SMTP_PASS: z.string().optional().default(''),
  SMTP_FROM: z.string().default('Aadhi Aanandha Palace <no-reply@aadhiaanandhapalace.com>')
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('Invalid environment configuration:', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

const env = parsed.data;

if (env.NODE_ENV === 'production') {
  if (
    env.JWT_ACCESS_SECRET.startsWith('dev_only_') ||
    env.JWT_REFRESH_SECRET.startsWith('dev_only_')
  ) {
    throw new Error('Production deployment requires explicit JWT_ACCESS_SECRET and JWT_REFRESH_SECRET.');
  }
}

export const integrationsStatus = () => ({
  razorpay: Boolean(env.RAZORPAY_KEY_ID && env.RAZORPAY_KEY_SECRET),
  razorpayMode: env.RAZORPAY_KEY_ID.startsWith('rzp_test_')
    ? 'test'
    : env.RAZORPAY_KEY_ID && env.RAZORPAY_KEY_SECRET
      ? 'live'
      : 'unconfigured',
  razorpayWebhook: Boolean(env.RAZORPAY_WEBHOOK_SECRET),
  whatsapp: Boolean(env.WHATSAPP_ACCESS_TOKEN && env.WHATSAPP_PHONE_NUMBER_ID),
  cloudinary: Boolean(env.CLOUDINARY_CLOUD_NAME && env.CLOUDINARY_API_KEY && env.CLOUDINARY_API_SECRET),
  smtp: Boolean(env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASS)
});

export default env;
