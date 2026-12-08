import mongoose from 'mongoose';

const localizedTextSchema = new mongoose.Schema(
  {
    en: { type: String, default: '', trim: true },
    ta: { type: String, default: '', trim: true }
  },
  { _id: false }
);

const gallerySchema = new mongoose.Schema(
  {
    propertyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Property',
      required: true,
      index: true
    },
    title: { type: localizedTextSchema, default: () => ({}) },
    altText: { type: localizedTextSchema, default: () => ({}) },
    category: {
      type: String,
      enum: ['exterior', 'rooms', 'facilities', 'surroundings'],
      default: 'exterior',
      index: true
    },
    imageUrl: { type: String, required: true },
    publicId: { type: String, default: '' },
    displayOrder: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true, index: true }
  },
  { timestamps: true }
);

export default mongoose.model('Gallery', gallerySchema);
