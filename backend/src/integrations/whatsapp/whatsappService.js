import crypto from 'crypto';
import axios from 'axios';
import env from '../../config/env.js';
import { Booking, Notification } from '../../models/index.js';
import { formatDisplayDateIST } from '../../utils/dateUtils.js';

export const isWhatsAppConfigured = () =>
  Boolean(env.WHATSAPP_ACCESS_TOKEN && env.WHATSAPP_PHONE_NUMBER_ID);

export const normalizeWhatsAppPhone = (rawPhone) => {
  const digits = String(rawPhone || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.length === 10) return `91${digits}`;
  return digits;
};

const TEMPLATE_BY_CATEGORY = {
  booking_confirmation: () => env.WHATSAPP_TEMPLATE_BOOKING_CONFIRM,
  payment_confirmation: () => env.WHATSAPP_TEMPLATE_PAYMENT_CONFIRM,
  booking_cancellation: () => env.WHATSAPP_TEMPLATE_BOOKING_CANCEL,
  refund_status: () => env.WHATSAPP_TEMPLATE_REFUND_STATUS,
  checkin_reminder: () => env.WHATSAPP_TEMPLATE_CHECKIN_REMINDER,
  checkout_reminder: () => env.WHATSAPP_TEMPLATE_CHECKOUT_REMINDER
};

export const formatBookingConfirmationText = ({
  customerName,
  bookingReference,
  roomSummary,
  checkInFormatted,
  checkOutFormatted,
  guestCount,
  totalAmountFormatted,
  paymentStatusLabel
}) => `AADHI AANANDHA PALACE

Hello ${customerName},

Your booking has been confirmed successfully!

Booking Details:

Booking ID: ${bookingReference}

Room: ${roomSummary}

Check-in: ${checkInFormatted}

Check-out: ${checkOutFormatted}

Guests: ${guestCount}

Total Amount: ${totalAmountFormatted}

Payment Status: ${paymentStatusLabel}

Thank you for choosing Aadhi Aanandha Palace.

We look forward to welcoming you!`;

const buildTemplateParameters = (category, booking, extra = {}) => {
  const customerName = booking.customer?.fullName || 'Guest';
  const roomSummary = (booking.rooms || [])
    .map((r) => `Room ${r.roomNumber}${r.roomName ? ` (${r.roomName})` : ''}`)
    .join(', ');
  const checkInFormatted = formatDisplayDateIST(booking.checkInDate);
  const checkOutFormatted = formatDisplayDateIST(booking.checkOutDate);
  const totalAmountFormatted = `₹${Number(booking.totalAmount || 0).toLocaleString('en-IN')}`;
  const paymentStatusLabel = String(booking.paymentStatus || 'pending').toUpperCase();

  const formattedPreview =
    category === 'booking_confirmation'
      ? formatBookingConfirmationText({
          customerName,
          bookingReference: booking.bookingReference,
          roomSummary,
          checkInFormatted,
          checkOutFormatted,
          guestCount: booking.guestCount,
          totalAmountFormatted,
          paymentStatusLabel
        })
      : `[${category}] ${booking.bookingReference} - ${customerName} (${roomSummary}, ${checkInFormatted} to ${checkOutFormatted})`;

  const parameters = [
    { type: 'text', text: customerName },
    { type: 'text', text: booking.bookingReference },
    { type: 'text', text: roomSummary || 'Room' },
    { type: 'text', text: checkInFormatted },
    { type: 'text', text: checkOutFormatted },
    { type: 'text', text: String(booking.guestCount) },
    { type: 'text', text: totalAmountFormatted },
    { type: 'text', text: extra.statusOverride || paymentStatusLabel }
  ];

  return { parameters, formattedPreview };
};

/**
 * Queues a WhatsApp notification in MongoDB and dispatches asynchronously.
 * Never throws or blocks a confirmed booking if Meta API is unavailable.
 */
export const queueBookingWhatsAppNotification = async ({
  bookingId,
  category = 'booking_confirmation',
  extra = {},
  ignoreOptIn = false
}) => {
  try {
    const booking = await Booking.findById(bookingId)
      .populate('customer')
      .lean();

    if (!booking || !booking.customer) {
      return null;
    }

    if (!ignoreOptIn && !booking.whatsappOptIn && !booking.customer.whatsappOptIn) {
      return null;
    }

    const whatsappNumber = normalizeWhatsAppPhone(
      booking.customer.whatsappNumber || booking.customer.phone
    );
    if (!whatsappNumber) {
      return null;
    }

    const templateName = (TEMPLATE_BY_CATEGORY[category] || TEMPLATE_BY_CATEGORY.booking_confirmation)();
    const { parameters, formattedPreview } = buildTemplateParameters(category, booking, extra);

    const notification = await Notification.create({
      propertyId: booking.propertyId,
      customer: booking.customer._id,
      booking: booking._id,
      whatsappNumber,
      channel: 'whatsapp',
      templateName,
      messageCategory: category,
      payload: {
        messaging_product: 'whatsapp',
        to: whatsappNumber,
        type: 'template',
        template: {
          name: templateName,
          language: {
            code: booking.language === 'ta' ? 'ta' : env.WHATSAPP_TEMPLATE_LANGUAGE || 'en'
          },
          components: [{ type: 'body', parameters }]
        }
      },
      formattedPreview,
      deliveryStatus: isWhatsAppConfigured() ? 'queued' : 'awaiting_credentials',
      errorInfo: isWhatsAppConfigured()
        ? ''
        : 'Meta WhatsApp Cloud API credentials (WHATSAPP_ACCESS_TOKEN / WHATSAPP_PHONE_NUMBER_ID) are awaiting client configuration.',
      nextRetryAt: isWhatsAppConfigured() ? new Date() : null
    });

    if (isWhatsAppConfigured()) {
      // Fire-and-forget immediate dispatch; failures stay queued for retry worker
      setImmediate(() => {
        dispatchWhatsAppNotification(notification._id).catch(() => {});
      });
    }

    return notification;
  } catch (err) {
    console.error('[WhatsApp] Failed to queue notification:', err.message);
    return null;
  }
};

export const dispatchWhatsAppNotification = async (notificationId) => {
  const notification = await Notification.findById(notificationId);
  if (!notification) return null;

  if (!isWhatsAppConfigured()) {
    notification.deliveryStatus = 'awaiting_credentials';
    notification.errorInfo =
      'Meta WhatsApp Cloud API credentials are not configured.';
    notification.nextRetryAt = null;
    await notification.save();
    return notification;
  }

  try {
    const endpoint = `https://graph.facebook.com/${env.WHATSAPP_API_VERSION}/${env.WHATSAPP_PHONE_NUMBER_ID}/messages`;
    const response = await axios.post(endpoint, notification.payload, {
      headers: {
        Authorization: `Bearer ${env.WHATSAPP_ACCESS_TOKEN}`,
        'Content-Type': 'application/json'
      },
      timeout: 10000
    });

    const msgId = response.data?.messages?.[0]?.id || '';
    notification.deliveryStatus = 'sent';
    notification.providerMessageId = msgId;
    notification.apiResponse = response.data;
    notification.errorInfo = '';
    notification.sentAt = new Date();
    notification.nextRetryAt = null;
    await notification.save();
    return notification;
  } catch (err) {
    const apiErr = err.response?.data?.error?.message || err.message;
    notification.retryCount += 1;
    notification.apiResponse = err.response?.data || null;
    notification.errorInfo = apiErr;

    if (notification.retryCount >= notification.maxRetries) {
      notification.deliveryStatus = 'failed';
      notification.nextRetryAt = null;
    } else {
      notification.deliveryStatus = 'queued';
      const backoffMs = Math.pow(2, notification.retryCount) * 60 * 1000;
      notification.nextRetryAt = new Date(Date.now() + backoffMs);
    }

    await notification.save();
    return notification;
  }
};

export const verifyMetaWebhookSignature = (rawBodyBuffer, signatureHeader) => {
  if (!env.META_APP_SECRET || !signatureHeader || !rawBodyBuffer) {
    return false;
  }
  const expected =
    'sha256=' +
    crypto.createHmac('sha256', env.META_APP_SECRET).update(rawBodyBuffer).digest('hex');

  const expectedBuf = Buffer.from(expected, 'utf8');
  const actualBuf = Buffer.from(String(signatureHeader), 'utf8');
  if (expectedBuf.length !== actualBuf.length) {
    return false;
  }
  return crypto.timingSafeEqual(expectedBuf, actualBuf);
};
