import mongoose from 'mongoose';

const bookedRoomSchema = new mongoose.Schema(
  {
    room: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Room',
      required: true
    },
    roomNumber: { type: String, required: true },
    roomName: { type: String, default: '' },
    pricePerNight: { type: Number, required: true, min: 0 },
    nights: { type: Number, required: true, min: 1 },
    subtotal: { type: Number, required: true, min: 0 }
  },
  { _id: false }
);

const pricingBreakdownNightSchema = new mongoose.Schema(
  {
    nightDate: { type: String, required: true },
    baseRate: { type: Number, required: true },
    effectiveRate: { type: Number, required: true },
    appliedRules: { type: [String], default: [] }
  },
  { _id: false }
);

const bookingSchema = new mongoose.Schema(
  {
    propertyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Property',
      required: true,
      index: true
    },
    bookingReference: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true
    },
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Customer',
      required: true,
      index: true
    },
    room: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Room',
      required: true,
      index: true
    },
    rooms: {
      type: [bookedRoomSchema],
      validate: [(v) => Array.isArray(v) && v.length > 0, 'At least one room is required.']
    },
    checkInDate: { type: Date, required: true, index: true },
    checkOutDate: { type: Date, required: true, index: true },
    nights: { type: Number, required: true, min: 1 },
    guestCount: { type: Number, required: true, min: 1 },
    numberOfRooms: { type: Number, required: true, min: 1, default: 1 },
    bookingAmount: { type: Number, required: true, min: 0 },
    taxAmount: { type: Number, default: 0, min: 0 },
    discountAmount: { type: Number, default: 0, min: 0 },
    additionalCharges: { type: Number, default: 0, min: 0 },
    totalAmount: { type: Number, required: true, min: 0 },
    currency: { type: String, default: 'INR' },
    pricingBreakdown: { type: [pricingBreakdownNightSchema], default: [] },
    paymentStatus: {
      type: String,
      enum: ['pending', 'hold', 'paid', 'failed', 'refunded', 'partially_refunded'],
      default: 'pending',
      index: true
    },
    bookingStatus: {
      type: String,
      enum: [
        'pending_payment',
        'pending_approval',
        'confirmed',
        'checked_in',
        'checked_out',
        'cancelled',
        'expired'
      ],
      default: 'pending_payment',
      index: true
    },
    bookingSource: {
      type: String,
      enum: ['web', 'admin', 'walk_in'],
      default: 'web'
    },
    holdExpiresAt: { type: Date, default: null, index: true },
    idempotencyKey: { type: String, trim: true, default: undefined },
    specialRequests: { type: String, trim: true, maxlength: 500, default: '' },
    idPolicyAccepted: { type: Boolean, default: true },
    whatsappOptIn: { type: Boolean, default: false },
    language: { type: String, enum: ['en', 'ta'], default: 'en' },
    checkedInAt: { type: Date, default: null },
    checkedOutAt: { type: Date, default: null },
    cancellationDetails: {
      cancelledAt: { type: Date, default: null },
      cancelledBy: { type: String, enum: ['customer', 'admin', 'system', null], default: null },
      reason: { type: String, default: '' },
      refundAmount: { type: Number, default: 0 }
    }
  },
  { timestamps: true }
);

bookingSchema.pre('validate', function validateDates(next) {
  if (this.checkInDate && this.checkOutDate && this.checkOutDate <= this.checkInDate) {
    return next(new Error('Check-out date must be strictly after check-in date.'));
  }
  return next();
});

bookingSchema.index({ propertyId: 1, bookingStatus: 1, checkInDate: 1, checkOutDate: 1 });
bookingSchema.index(
  { propertyId: 1, idempotencyKey: 1 },
  {
    unique: true,
    partialFilterExpression: { idempotencyKey: { $type: 'string' } }
  }
);
bookingSchema.index({ propertyId: 1, createdAt: -1 });

export default mongoose.model('Booking', bookingSchema);
