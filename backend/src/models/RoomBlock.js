import mongoose from 'mongoose';

const roomBlockSchema = new mongoose.Schema(
  {
    propertyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Property',
      required: true,
      index: true
    },
    room: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Room',
      required: true,
      index: true
    },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    blockType: {
      type: String,
      enum: ['maintenance', 'renovation', 'owner_hold'],
      default: 'maintenance'
    },
    reason: { type: String, trim: true, default: '' },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    },
    isActive: { type: Boolean, default: true, index: true }
  },
  { timestamps: true }
);

roomBlockSchema.pre('validate', function validateBlockDates(next) {
  if (this.startDate && this.endDate && this.endDate <= this.startDate) {
    return next(new Error('Block endDate must be after startDate.'));
  }
  return next();
});

roomBlockSchema.index({ room: 1, isActive: 1, startDate: 1, endDate: 1 });

export default mongoose.model('RoomBlock', roomBlockSchema);
