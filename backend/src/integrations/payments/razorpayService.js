import crypto from 'crypto';
import Razorpay from 'razorpay';
import env from '../../config/env.js';
import { ApiError } from '../../utils/ApiError.js';

let razorpayClient = null;

export const isRazorpayConfigured = () =>
  Boolean(env.RAZORPAY_KEY_ID && env.RAZORPAY_KEY_SECRET);

export const getRazorpayMode = () => {
  if (!isRazorpayConfigured()) return 'unconfigured';
  return env.RAZORPAY_KEY_ID.startsWith('rzp_test_') ? 'test' : 'live';
};

export const testRazorpayConnectivity = async () => {
  const client = getRazorpayClient();
  await client.orders.all({ count: 1 });
  return {
    connected: true,
    mode: getRazorpayMode()
  };
};

export const getRazorpayClient = () => {
  if (!isRazorpayConfigured()) {
    throw new ApiError(
      503,
      'Online payment gateway (Razorpay) credentials are awaiting client configuration.',
      'PAYMENT_GATEWAY_NOT_CONFIGURED'
    );
  }
  if (!razorpayClient) {
    razorpayClient = new Razorpay({
      key_id: env.RAZORPAY_KEY_ID,
      key_secret: env.RAZORPAY_KEY_SECRET
    });
  }
  return razorpayClient;
};

export const createGatewayOrder = async ({ amountInRupees, currency = 'INR', receipt, notes = {} }) => {
  const client = getRazorpayClient();
  const amountPaise = Math.round(Number(amountInRupees) * 100);
  if (amountPaise < 100) {
    throw new ApiError(400, 'Minimum online payable amount is ₹1.00.', 'INVALID_PAYMENT_AMOUNT');
  }

  return client.orders.create({
    amount: amountPaise,
    currency,
    receipt,
    notes
  });
};

export const verifyPaymentSignature = ({ orderId, paymentId, signature }) => {
  if (!isRazorpayConfigured()) {
    throw new ApiError(
      503,
      'Online payment gateway credentials are not configured.',
      'PAYMENT_GATEWAY_NOT_CONFIGURED'
    );
  }
  if (!orderId || !paymentId || !signature) {
    return false;
  }

  const expected = crypto
    .createHmac('sha256', env.RAZORPAY_KEY_SECRET)
    .update(`${orderId}|${paymentId}`)
    .digest('hex');

  const expectedBuf = Buffer.from(expected, 'utf8');
  const actualBuf = Buffer.from(String(signature), 'utf8');
  if (expectedBuf.length !== actualBuf.length) {
    return false;
  }
  return crypto.timingSafeEqual(expectedBuf, actualBuf);
};

export const verifyWebhookSignature = (rawBodyBuffer, signature) => {
  if (!env.RAZORPAY_WEBHOOK_SECRET || !signature || !rawBodyBuffer) {
    return false;
  }
  const expected = crypto
    .createHmac('sha256', env.RAZORPAY_WEBHOOK_SECRET)
    .update(rawBodyBuffer)
    .digest('hex');

  const expectedBuf = Buffer.from(expected, 'utf8');
  const actualBuf = Buffer.from(String(signature), 'utf8');
  if (expectedBuf.length !== actualBuf.length) {
    return false;
  }
  return crypto.timingSafeEqual(expectedBuf, actualBuf);
};

export const initiateGatewayRefund = async ({ gatewayPaymentId, amountInRupees, notes = {} }) => {
  const client = getRazorpayClient();
  const amountPaise = Math.round(Number(amountInRupees) * 100);
  return client.payments.refund(gatewayPaymentId, {
    amount: amountPaise,
    notes
  });
};
