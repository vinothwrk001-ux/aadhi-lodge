import mongoose from 'mongoose';

const paymentSchema = new mongoose.Schema(
  {
    propertyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Property',
      required: true,
      index: true
    },
    paymentReference: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true
    },
    booking: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Booking',
      required: true,
      index: true
    },
    gateway: {
      type: String,
      enum: ['razorpay', 'cash', 'upi_manual', 'bank_transfer'],
      default: 'razorpay'
    },
    gatewayOrderId: { type: String, trim: true, default: undefined },
    gatewayPaymentId: { type: String, trim: true, default: undefined },
    gatewaySignature: { type: String, trim: true, default: '' },
    method: { type: String, default: '' },
    amount: { type: Number, required: true, min: 0 },
    currency: { type: String, default: 'INR' },
    paymentStatus: {
      type: String,
      enum: ['created', 'authorized', 'captured', 'failed', 'refunded', 'partially_refunded'],
      default: 'created',
      index: true
    },
    refundStatus: {
      type: String,
      enum: ['none', 'initiated', 'processed', 'failed'],
      default: 'none'
    },
    refundId: { type: String, default: '' },
    refundAmount: { type: Number, default: 0, min: 0 },
    webhookVerified: { type: Boolean, default: false },
    processedWebhookEventIds: { type: [String], default: [] },
    failureReason: { type: String, default: '' },
    paidAt: { type: Date, default: null },
    refundedAt: { type: Date, default: null }
  },
  { timestamps: true }
);

paymentSchema.index({ gatewayOrderId: 1 }, { unique: true, sparse: true });
paymentSchema.index({ gatewayPaymentId: 1 }, { unique: true, sparse: true });

export default mongoose.model('Payment', paymentSchema);
