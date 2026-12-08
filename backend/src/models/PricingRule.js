import mongoose from 'mongoose';

const pricingRuleSchema = new mongoose.Schema(
  {
    propertyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Property',
      required: true,
      index: true
    },
    name: { type: String, required: true, trim: true },
    ruleType: {
      type: String,
      enum: ['base', 'daily', 'weekend', 'special_date', 'seasonal', 'discount', 'tax', 'additional_charge'],
      required: true,
      index: true
    },
    room: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Room',
      default: null,
      index: true
    },
    roomCategory: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'RoomCategory',
      default: null,
      index: true
    },
    priority: { type: Number, default: 10 },
    startDate: { type: Date, default: null },
    endDate: { type: Date, default: null },
    daysOfWeek: { type: [Number], default: [] }, // 0 = Sun ... 6 = Sat
    adjustmentType: {
      type: String,
      enum: ['fixed_rate', 'percentage_markup', 'percentage_discount', 'flat_amount'],
      required: true
    },
    value: { type: Number, required: true, min: 0 },
    isActive: { type: Boolean, default: true, index: true }
  },
  { timestamps: true }
);

pricingRuleSchema.index({ propertyId: 1, isActive: 1, priority: -1 });

export default mongoose.model('PricingRule', pricingRuleSchema);
