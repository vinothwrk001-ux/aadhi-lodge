import mongoose from 'mongoose';

const localizedTextSchema = new mongoose.Schema(
  {
    en: { type: String, default: '', trim: true },
    ta: { type: String, default: '', trim: true }
  },
  { _id: false }
);

const roomImageSchema = new mongoose.Schema(
  {
    url: { type: String, required: true },
    publicId: { type: String, default: '' },
    alt: { type: localizedTextSchema, default: () => ({}) },
    isPrimary: { type: Boolean, default: false }
  },
  { _id: true }
);

const roomSchema = new mongoose.Schema(
  {
    propertyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Property',
      required: true,
      index: true
    },
    roomNumber: { type: String, required: true, trim: true },
    roomName: { type: localizedTextSchema, required: true },
    floor: {
      type: String,
      enum: ['ground', 'first'],
      required: true,
      index: true
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'RoomCategory',
      default: null,
      index: true
    },
    categoryLabel: { type: localizedTextSchema, default: () => ({ en: '', ta: '' }) },
    isAC: { type: Boolean, default: true },
    maxGuests: { type: Number, required: true, min: 1, max: 12, default: 2 },
    description: { type: localizedTextSchema, default: () => ({}) },
    facilities: {
      type: [String],
      default: ['Full AC', 'Wi-Fi', 'Parking']
    },
    images: { type: [roomImageSchema], default: [] },
    basePrice: { type: Number, min: 0, default: 0 },
    pricingConfigured: { type: Boolean, default: false },
    availabilityStatus: {
      type: String,
      enum: ['available', 'maintenance', 'inactive'],
      default: 'available',
      index: true
    },
    displayOrder: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true, index: true }
  },
  { timestamps: true }
);

roomSchema.index({ propertyId: 1, roomNumber: 1 }, { unique: true });

export default mongoose.model('Room', roomSchema);
