import mongoose from 'mongoose';

const customerSchema = new mongoose.Schema(
  {
    propertyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Property',
      required: true,
      index: true
    },
    fullName: { type: String, required: true, trim: true, maxlength: 120 },
    phone: { type: String, required: true, trim: true, index: true },
    whatsappNumber: { type: String, trim: true, default: '' },
    email: { type: String, trim: true, lowercase: true, default: '', index: true },
    idPolicyReference: { type: String, trim: true, default: '' },
    whatsappOptIn: { type: Boolean, default: false },
    preferredLanguage: { type: String, enum: ['en', 'ta'], default: 'en' },
    totalBookings: { type: Number, default: 0, min: 0 },
    lastBookingAt: { type: Date, default: null },
    notes: { type: String, default: '', maxlength: 500 }
  },
  { timestamps: true }
);

customerSchema.index({ propertyId: 1, phone: 1 }, { unique: true });

export default mongoose.model('Customer', customerSchema);
