import env from '../config/env.js';
import { Notification, Payment } from '../models/index.js';
import { confirmBookingAfterPayment } from '../services/bookingService.js';
import { verifyWebhookSignature } from '../integrations/payments/razorpayService.js';
import {
  queueBookingWhatsAppNotification,
  verifyMetaWebhookSignature
} from '../integrations/whatsapp/whatsappService.js';

/**
 * Razorpay Webhook Handler (receives raw Buffer body for HMAC verification).
 * Protects against duplicate webhooks and confirms bookings even if browser closed early.
 */
export const handleRazorpayWebhook = async (req, res) => {
  try {
    const signature = req.headers['x-razorpay-signature'];
    const rawBody = req.body;

    if (!verifyWebhookSignature(rawBody, signature)) {
      return res.status(400).json({ success: false, message: 'Invalid webhook signature.' });
    }

    const event = JSON.parse(rawBody.toString('utf8'));
    const eventId = req.headers['x-razorpay-event-id'] || `${event.event}_${event.created_at}`;
    const paymentEntity = event.payload?.payment?.entity;

    if (!paymentEntity || !paymentEntity.order_id) {
      return res.status(200).json({ received: true });
    }

    const payment = await Payment.findOne({ gatewayOrderId: paymentEntity.order_id });
    if (!payment) {
      return res.status(200).json({ received: true, note: 'Unrecognized order' });
    }

    // Duplicate webhook protection
    if (payment.processedWebhookEventIds.includes(eventId)) {
      return res.status(200).json({ received: true, duplicate: true });
    }

    payment.processedWebhookEventIds.push(eventId);
    payment.webhookVerified = true;

    if (event.event === 'payment.captured' || event.event === 'order.paid') {
      payment.gatewayPaymentId = paymentEntity.id;
      payment.method = paymentEntity.method || payment.method;
      payment.paymentStatus = 'captured';
      payment.paidAt = payment.paidAt || new Date();
      await payment.save();

      await confirmBookingAfterPayment({
        bookingId: payment.booking,
        paymentId: payment._id
      });

      queueBookingWhatsAppNotification({
        bookingId: payment.booking,
        category: 'booking_confirmation'
      }).catch(() => {});
    } else if (event.event === 'payment.failed') {
      if (payment.paymentStatus !== 'captured') {
        payment.paymentStatus = 'failed';
        payment.failureReason = paymentEntity.error_description || 'Payment failed at gateway';
        await payment.save();
      }
    } else if (event.event === 'refund.processed') {
      const refundEntity = event.payload?.refund?.entity;
      payment.refundStatus = 'processed';
      payment.refundId = refundEntity?.id || payment.refundId;
      payment.refundedAt = new Date();
      payment.paymentStatus =
        payment.refundAmount >= payment.amount ? 'refunded' : 'partially_refunded';
      await payment.save();

      queueBookingWhatsAppNotification({
        bookingId: payment.booking,
        category: 'refund_status',
        extra: { statusOverride: 'REFUND PROCESSED' }
      }).catch(() => {});
    } else {
      await payment.save();
    }

    return res.status(200).json({ received: true });
  } catch (err) {
    console.error('[RazorpayWebhook] Error:', err.message);
    return res.status(500).json({ success: false });
  }
};

/**
 * Meta WhatsApp Cloud API Webhook Verification (GET).
 */
export const verifyWhatsAppWebhook = (req, res) => {
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];

  if (
    mode === 'subscribe' &&
    env.WHATSAPP_WEBHOOK_VERIFY_TOKEN &&
    token === env.WHATSAPP_WEBHOOK_VERIFY_TOKEN
  ) {
    return res.status(200).send(challenge);
  }
  return res.status(403).send('Verification failed');
};

/**
 * Meta WhatsApp Cloud API Delivery Status Webhook (POST).
 */
export const handleWhatsAppWebhook = async (req, res) => {
  try {
    if (env.META_APP_SECRET) {
      const sig = req.headers['x-hub-signature-256'];
      if (!verifyMetaWebhookSignature(req.body, sig)) {
        return res.status(401).json({ success: false, message: 'Invalid Meta signature.' });
      }
    }

    const payload = Buffer.isBuffer(req.body)
      ? JSON.parse(req.body.toString('utf8'))
      : req.body;

    const entries = payload?.entry || [];
    for (const entry of entries) {
      for (const change of entry.changes || []) {
        const statuses = change.value?.statuses || [];
        for (const st of statuses) {
          if (!st.id) continue;
          const update = {
            deliveryStatus:
              st.status === 'delivered'
                ? 'delivered'
                : st.status === 'read'
                  ? 'read'
                  : st.status === 'failed'
                    ? 'failed'
                    : 'sent'
          };
          if (st.status === 'delivered') {
            update.deliveredAt = new Date();
          }
          if (st.errors?.[0]?.message) {
            update.errorInfo = st.errors[0].message;
          }
          await Notification.updateOne({ providerMessageId: st.id }, { $set: update });
        }
      }
    }

    return res.status(200).json({ received: true });
  } catch (err) {
    console.error('[WhatsAppWebhook] Error:', err.message);
    return res.status(500).json({ success: false });
  }
};
