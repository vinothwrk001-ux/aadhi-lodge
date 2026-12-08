import { PricingRule } from '../models/index.js';
import { enumerateNightDates, parseISODateOnly } from '../utils/dateUtils.js';

const RULE_TYPE_WEIGHT = {
  special_date: 50,
  seasonal: 40,
  weekend: 30,
  daily: 20,
  base: 10
};

const scopeWeight = (rule) => {
  if (rule.room) return 300;
  if (rule.roomCategory) return 200;
  return 100;
};

const matchesNightRule = (rule, room, nightDateObj) => {
  if (rule.room && String(rule.room) !== String(room._id)) return false;
  if (rule.roomCategory && (!room.category || String(rule.roomCategory) !== String(room.category._id || room.category))) {
    return false;
  }

  if (rule.startDate && nightDateObj < new Date(rule.startDate)) return false;
  if (rule.endDate && nightDateObj > new Date(rule.endDate)) return false;

  if (Array.isArray(rule.daysOfWeek) && rule.daysOfWeek.length > 0) {
    if (!rule.daysOfWeek.includes(nightDateObj.getUTCDay())) {
      return false;
    }
  } else if (rule.ruleType === 'weekend') {
    const day = nightDateObj.getUTCDay();
    if (day !== 5 && day !== 6 && day !== 0) return false;
  }

  return true;
};

const applyAdjustment = (baseRate, rule) => {
  if (!rule) return baseRate;
  switch (rule.adjustmentType) {
    case 'fixed_rate':
      return Math.max(0, Number(rule.value));
    case 'percentage_markup':
      return Math.max(0, Math.round(baseRate * (1 + Number(rule.value) / 100)));
    case 'percentage_discount':
      return Math.max(0, Math.round(baseRate * (1 - Number(rule.value) / 100)));
    case 'flat_amount':
      return Math.max(0, Math.round(baseRate + Number(rule.value)));
    default:
      return baseRate;
  }
};

/**
 * Calculates server-authoritative pricing for selected rooms across [checkInDate, checkOutDate).
 */
export const calculateStayPricing = async ({
  propertyId,
  rooms,
  checkInDate,
  checkOutDate,
  settings
}) => {
  const nightKeys = enumerateNightDates(checkInDate, checkOutDate);
  const rules = await PricingRule.find({ propertyId, isActive: true }).lean();

  const nightlyRules = rules.filter((r) =>
    ['base', 'daily', 'weekend', 'special_date', 'seasonal'].includes(r.ruleType)
  );
  const discountRules = rules.filter((r) => r.ruleType === 'discount');
  const taxRules = rules.filter((r) => r.ruleType === 'tax');
  const additionalChargeRules = rules.filter((r) => r.ruleType === 'additional_charge');

  const roomQuotes = [];
  let bookingAmount = 0;
  const pricingBreakdown = [];

  for (const room of rooms) {
    let roomSubtotal = 0;
    const baseRate = Number(room.basePrice || 0);

    for (const nightKey of nightKeys) {
      const nightDateObj = parseISODateOnly(nightKey);
      const matching = nightlyRules
        .filter((r) => matchesNightRule(r, room, nightDateObj))
        .sort((a, b) => {
          const diffScope = scopeWeight(b) - scopeWeight(a);
          if (diffScope !== 0) return diffScope;
          const diffPriority = (b.priority || 0) - (a.priority || 0);
          if (diffPriority !== 0) return diffPriority;
          return (RULE_TYPE_WEIGHT[b.ruleType] || 0) - (RULE_TYPE_WEIGHT[a.ruleType] || 0);
        });

      const winningRule = matching[0] || null;
      const effectiveRate = applyAdjustment(baseRate, winningRule);
      roomSubtotal += effectiveRate;

      pricingBreakdown.push({
        nightDate: nightKey,
        baseRate,
        effectiveRate,
        appliedRules: winningRule ? [winningRule.name] : ['Room Base Rate']
      });
    }

    bookingAmount += roomSubtotal;
    roomQuotes.push({
      room: room._id,
      roomNumber: room.roomNumber,
      roomName: room.roomName?.en || room.roomNumber,
      pricePerNight: nightKeys.length > 0 ? Math.round(roomSubtotal / nightKeys.length) : baseRate,
      nights: nightKeys.length,
      subtotal: roomSubtotal
    });
  }

  // Apply top active discount rule (if any matching stay dates)
  let discountAmount = 0;
  const activeDiscounts = discountRules
    .filter((r) => (!r.startDate || checkInDate >= new Date(r.startDate)) && (!r.endDate || checkOutDate <= new Date(r.endDate)))
    .sort((a, b) => (b.priority || 0) - (a.priority || 0));

  if (activeDiscounts[0]) {
    const d = activeDiscounts[0];
    if (d.adjustmentType === 'percentage_discount') {
      discountAmount = Math.round((bookingAmount * Number(d.value)) / 100);
    } else if (d.adjustmentType === 'flat_amount') {
      discountAmount = Math.min(bookingAmount, Math.round(Number(d.value)));
    }
  }

  const taxableBase = Math.max(0, bookingAmount - discountAmount);

  // Additional charges
  let additionalCharges = 0;
  for (const charge of additionalChargeRules) {
    if (charge.adjustmentType === 'flat_amount') {
      additionalCharges += Math.round(Number(charge.value));
    } else if (charge.adjustmentType === 'percentage_markup') {
      additionalCharges += Math.round((taxableBase * Number(charge.value)) / 100);
    }
  }

  // Taxes (explicit active tax rule overrides defaultTaxPercent)
  let taxAmount = 0;
  const activeTaxRule = taxRules.sort((a, b) => (b.priority || 0) - (a.priority || 0))[0];
  if (activeTaxRule) {
    if (activeTaxRule.adjustmentType === 'percentage_markup') {
      taxAmount = Math.round(((taxableBase + additionalCharges) * Number(activeTaxRule.value)) / 100);
    } else if (activeTaxRule.adjustmentType === 'flat_amount') {
      taxAmount = Math.round(Number(activeTaxRule.value));
    }
  } else {
    const defaultTaxPercent = Number(settings?.bookingConfig?.defaultTaxPercent || 0);
    if (defaultTaxPercent > 0) {
      taxAmount = Math.round(((taxableBase + additionalCharges) * defaultTaxPercent) / 100);
    }
  }

  const totalAmount = Math.max(0, taxableBase + additionalCharges + taxAmount);

  return {
    nights: nightKeys.length,
    roomQuotes,
    bookingAmount,
    discountAmount,
    additionalCharges,
    taxAmount,
    totalAmount,
    currency: settings?.bookingConfig?.currency || 'INR',
    pricingBreakdown
  };
};
