import mongoose from 'mongoose';

const propertySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    totalRooms: { type: Number, required: true, min: 1, default: 9 },
    floors: { type: [String], default: ['ground', 'first'] },
    location: {
      locality: { type: String, default: 'Alandurai' },
      city: { type: String, default: 'Coimbatore' },
      state: { type: String, default: 'Tamil Nadu' },
      country: { type: String, default: 'India' }
    },
    timezone: { type: String, default: 'Asia/Kolkata' },
    currency: { type: String, default: 'INR' },
    isActive: { type: Boolean, default: true }
  },
  { timestamps: true }
);

export default mongoose.model('Property', propertySchema);
