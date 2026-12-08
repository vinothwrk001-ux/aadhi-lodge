import mongoose from 'mongoose';

/**
 * Atomic per-room, per-night lock guaranteeing zero double bookings even under
 * high concurrency or standalone MongoDB topologies without replica-set transactions.
 */
const roomNightLockSchema = new mongoose.Schema(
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
      required: true
    },
    nightDate: {
      type: String,
      required: true
    },
    booking: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Booking',
      required: true,
      index: true
    },
    status: {
      type: String,
      enum: ['hold', 'confirmed'],
      default: 'hold'
    },
    holdExpiresAt: {
      type: Date,
      default: null,
      index: true
    }
  },
  { timestamps: true }
);

roomNightLockSchema.index({ room: 1, nightDate: 1 }, { unique: true });

export default mongoose.model('RoomNightLock', roomNightLockSchema);
