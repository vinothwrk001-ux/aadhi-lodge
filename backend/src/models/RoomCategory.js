import mongoose from 'mongoose';

const localizedTextSchema = new mongoose.Schema(
  {
    en: { type: String, default: '', trim: true },
    ta: { type: String, default: '', trim: true }
  },
  { _id: false }
);

const roomCategorySchema = new mongoose.Schema(
  {
    propertyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Property',
      required: true,
      index: true
    },
    slug: { type: String, required: true, trim: true, lowercase: true },
    name: { type: localizedTextSchema, required: true },
    description: { type: localizedTextSchema, default: () => ({}) },
    defaultCapacity: { type: Number, min: 1, max: 10, default: 2 },
    defaultAmenities: { type: [String], default: ['Full AC', 'Wi-Fi', 'Parking Access'] },
    basePrice: { type: Number, min: 0, default: null },
    isActive: { type: Boolean, default: true }
  },
  { timestamps: true }
);

roomCategorySchema.index({ propertyId: 1, slug: 1 }, { unique: true });

export default mongoose.model('RoomCategory', roomCategorySchema);
