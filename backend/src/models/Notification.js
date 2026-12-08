import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema(
  {
    propertyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Property',
      required: true,
      index: true
    },
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Customer',
      default: null,
      index: true
    },
    booking: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Booking',
      default: null,
      index: true
    },
    whatsappNumber: { type: String, trim: true, default: '' },
    recipientEmail: { type: String, trim: true, default: '' },
    channel: {
      type: String,
      enum: ['whatsapp', 'email'],
      default: 'whatsapp'
    },
    templateName: { type: String, required: true, trim: true },
    messageCategory: {
      type: String,
      enum: [
        'booking_confirmation',
        'payment_confirmation',
        'booking_cancellation',
        'refund_status',
        'checkin_reminder',
        'checkout_reminder'
      ],
      required: true,
      index: true
    },
    payload: { type: mongoose.Schema.Types.Mixed, default: {} },
    formattedPreview: { type: String, default: '' },
    deliveryStatus: {
      type: String,
      enum: ['queued', 'sent', 'delivered', 'read', 'failed', 'awaiting_credentials'],
      default: 'queued',
      index: true
    },
    providerMessageId: { type: String, default: '', index: true },
    apiResponse: { type: mongoose.Schema.Types.Mixed, default: null },
    errorInfo: { type: String, default: '' },
    retryCount: { type: Number, default: 0, min: 0 },
    maxRetries: { type: Number, default: 3, min: 0 },
    nextRetryAt: { type: Date, default: null, index: true },
    sentAt: { type: Date, default: null },
    deliveredAt: { type: Date, default: null }
  },
  { timestamps: true }
);

notificationSchema.index({ deliveryStatus: 1, nextRetryAt: 1 });

export default mongoose.model('Notification', notificationSchema);
