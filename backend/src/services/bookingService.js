import crypto from 'crypto';
import mongoose from 'mongoose';
import env from '../config/env.js';
import { isTransactionSupported } from '../config/database.js';
import {
  Booking,
  CancellationRecord,
  Customer,
  Payment,
  Room,
  RoomBlock,
  RoomNightLock
} from '../models/index.js';
import { ApiError } from '../utils/ApiError.js';
import { formatUTCDateOnly, validateDateRange } from '../utils/dateUtils.js';
import { releaseExpiredHolds } from './availabilityService.js';
import { calculateStayPricing } from './pricingService.js';
import { getPropertySettings } from './propertyService.js';
import { recordAuditLog } from './auditService.js';

const generateBookingReference = () => {
  const now = new Date();
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, '0');
  const d = String(now.getUTCDate()).padStart(2, '0');
  const rand = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `AAP-${y}${m}${d}-${rand}`;
};

const runWithOptionalTransaction = async (fn) => {
  if (!isTransactionSupported()) {
    return fn(null);
  }
  const session = await mongoose.startSession();
  try {
    let result;
    await session.withTransaction(async () => {
      result = await fn(session);
    });
    return result;
  } finally {
    await session.endSession();
  }
};

/**
 * Concurrency-safe booking creation with atomic RoomNightLock enforcement.
 */
export const createBooking = async ({
  propertyId,
  roomIds,
  checkIn,
  checkOut,
  guestCount,
  guest,
  specialRequests = '',
  idPolicyAccepted = true,
  whatsappOptIn = false,
  language = 'en',
  bookingSource = 'web',
  idempotencyKey = undefined,
  actor = null
}) => {
  const dateCheck = validateDateRange(checkIn, checkOut, {
    allowPast: bookingSource !== 'web'
  });
  if (!dateCheck.valid) {
    throw new ApiError(400, dateCheck.message, 'INVALID_DATE_RANGE');
  }

  await releaseExpiredHolds(propertyId);

  if (idempotencyKey) {
    const existing = await Booking.findOne({ propertyId, idempotencyKey })
      .populate('customer')
      .populate('rooms.room')
      .lean();
    if (existing) {
      if (['expired', 'cancelled'].includes(existing.bookingStatus)) {
        await Booking.updateOne({ _id: existing._id }, { $unset: { idempotencyKey: '' } });
      } else {
        return existing;
      }
    }
  }

  const uniqueRoomIds = [...new Set(roomIds.map(String))];
  if (uniqueRoomIds.length === 0) {
    throw new ApiError(400, 'Please select at least one room.', 'NO_ROOMS_SELECTED');
  }

  const settings = await getPropertySettings(propertyId);
  const holdMinutes = settings?.bookingConfig?.holdMinutes || env.BOOKING_HOLD_MINUTES || 15;
  const holdExpiresAt = new Date(Date.now() + holdMinutes * 60 * 1000);

  const { checkInDate, checkOutDate, nights, nightKeys } = dateCheck;

  // Validate rooms exist, active, pricing configured (for web), and capacity sufficient
  const rooms = await Room.find({
    _id: { $in: uniqueRoomIds },
    propertyId,
    isActive: true
  })
    .populate('category', 'name slug')
    .lean();

  if (rooms.length !== uniqueRoomIds.length) {
    throw new ApiError(404, 'One or more selected rooms are unavailable or inactive.', 'ROOM_NOT_FOUND');
  }

  for (const r of rooms) {
    if (r.availabilityStatus !== 'available') {
      throw new ApiError(
        409,
        `Room ${r.roomNumber} is currently marked as ${r.availabilityStatus}.`,
        'ROOM_UNAVAILABLE'
      );
    }
    if (bookingSource === 'web' && (!r.pricingConfigured || Number(r.basePrice || 0) <= 0)) {
      throw new ApiError(
        400,
        `Online tariff for Room ${r.roomNumber} has not yet been configured by lodge management.`,
        'PRICING_NOT_CONFIGURED'
      );
    }
  }

  const totalCapacity = rooms.reduce((sum, r) => sum + (r.maxGuests || 0), 0);
  if (guestCount > totalCapacity) {
    throw new ApiError(
      400,
      `Selected rooms support up to ${totalCapacity} guests, but ${guestCount} guests were requested.`,
      'CAPACITY_EXCEEDED'
    );
  }

  // Check maintenance blocks
  const overlappingBlocks = await RoomBlock.find({
    propertyId,
    room: { $in: uniqueRoomIds },
    isActive: true,
    startDate: { $lt: checkOutDate },
    endDate: { $gt: checkInDate }
  }).lean();

  if (overlappingBlocks.length > 0) {
    throw new ApiError(
      409,
      'One or more selected rooms are blocked for maintenance during these dates.',
      'ROOM_BLOCKED'
    );
  }

  // Server-authoritative pricing
  const quote = await calculateStayPricing({
    propertyId,
    rooms,
    checkInDate,
    checkOutDate,
    settings
  });

  const normalizedPhone = guest.phone.replace(/\s+/g, '');
  const normalizedWhatsapp = (guest.whatsappNumber || guest.phone).replace(/\s+/g, '');

  const createdBooking = await runWithOptionalTransaction(async (session) => {
    const opts = session ? { session } : {};

    // Upsert Customer by propertyId + phone
    const customer = await Customer.findOneAndUpdate(
      { propertyId, phone: normalizedPhone },
      {
        $set: {
          fullName: guest.fullName,
          whatsappNumber: normalizedWhatsapp,
          email: guest.email || '',
          idPolicyReference: guest.idPolicyReference || '',
          whatsappOptIn: Boolean(whatsappOptIn),
          preferredLanguage: language,
          lastBookingAt: new Date()
        },
        $inc: { totalBookings: 1 }
      },
      { upsert: true, new: true, setDefaultsOnInsert: true, ...opts }
    );

    const bookingReference = generateBookingReference();
    const isAdminDirect = bookingSource === 'admin' || bookingSource === 'walk_in';

    const [booking] = await Booking.create(
      [
        {
          propertyId,
          bookingReference,
          customer: customer._id,
          room: rooms[0]._id,
          rooms: quote.roomQuotes,
          checkInDate,
          checkOutDate,
          nights,
          guestCount,
          numberOfRooms: rooms.length,
          bookingAmount: quote.bookingAmount,
          taxAmount: quote.taxAmount,
          discountAmount: quote.discountAmount,
          additionalCharges: quote.additionalCharges,
          totalAmount: quote.totalAmount,
          currency: quote.currency,
          pricingBreakdown: quote.pricingBreakdown,
          paymentStatus: isAdminDirect ? 'pending' : 'hold',
          bookingStatus: isAdminDirect ? 'confirmed' : 'pending_payment',
          bookingSource,
          holdExpiresAt: isAdminDirect ? null : holdExpiresAt,
          idempotencyKey,
          specialRequests,
          idPolicyAccepted,
          whatsappOptIn: Boolean(whatsappOptIn),
          language
        }
      ],
      opts
    );

    // Atomic per-room, per-night lock insertion
    const lockDocs = [];
    for (const roomId of uniqueRoomIds) {
      for (const nightDate of nightKeys) {
        lockDocs.push({
          propertyId,
          room: roomId,
          nightDate,
          booking: booking._id,
          status: isAdminDirect ? 'confirmed' : 'hold',
          holdExpiresAt: isAdminDirect ? null : holdExpiresAt
        });
      }
    }

    try {
      await RoomNightLock.insertMany(lockDocs, { ordered: true, ...opts });
    } catch (lockErr) {
      // If standalone MongoDB (no session rollback), compensate cleanly
      if (!session) {
        await RoomNightLock.deleteMany({ booking: booking._id });
        await Booking.deleteOne({ _id: booking._id });
        await Customer.updateOne({ _id: customer._id }, { $inc: { totalBookings: -1 } });
      }
      if (lockErr.code === 11000) {
        throw new ApiError(
          409,
          'Selected room is no longer available for one or more nights in this date range.',
          'ROOM_ALREADY_RESERVED'
        );
      }
      throw lockErr;
    }

    return booking;
  });

  await recordAuditLog({
    propertyId,
    actor: actor?._id || null,
    actorRole: actor?.role || 'customer',
    action: 'BOOKING_CREATED',
    entityType: 'Booking',
    entityId: createdBooking._id,
    afterState: {
      bookingReference: createdBooking.bookingReference,
      bookingStatus: createdBooking.bookingStatus,
      totalAmount: createdBooking.totalAmount
    }
  });

  return Booking.findById(createdBooking._id)
    .populate('customer')
    .populate('rooms.room')
    .lean();
};

export const confirmBookingAfterPayment = async ({ bookingId, paymentId }) => {
  const booking = await Booking.findById(bookingId);
  if (!booking) {
    throw new ApiError(404, 'Booking not found.', 'BOOKING_NOT_FOUND');
  }

  if (booking.bookingStatus === 'confirmed' || booking.bookingStatus === 'checked_in') {
    return booking;
  }

  if (booking.bookingStatus === 'cancelled') {
    throw new ApiError(409, 'Booking was already cancelled.', 'BOOKING_CANCELLED');
  }

  const settings = await getPropertySettings(booking.propertyId);
  const nextBookingStatus = settings?.bookingConfig?.manualApprovalRequired
    ? 'pending_approval'
    : 'confirmed';

  booking.paymentStatus = 'paid';
  booking.bookingStatus = nextBookingStatus;
  booking.holdExpiresAt = null;
  await booking.save();

  await RoomNightLock.updateMany(
    { booking: booking._id },
    { $set: { status: 'confirmed', holdExpiresAt: null } }
  );

  await recordAuditLog({
    propertyId: booking.propertyId,
    actorRole: 'system',
    action: 'BOOKING_PAYMENT_CONFIRMED',
    entityType: 'Booking',
    entityId: booking._id,
    afterState: {
      bookingStatus: booking.bookingStatus,
      paymentStatus: booking.paymentStatus,
      paymentId
    }
  });

  return booking;
};

export const cancelBooking = async ({
  bookingId,
  cancelledBy = 'customer',
  cancelledByUser = null,
  reason = ''
}) => {
  const booking = await Booking.findById(bookingId);
  if (!booking) {
    throw new ApiError(404, 'Booking not found.', 'BOOKING_NOT_FOUND');
  }

  if (booking.bookingStatus === 'cancelled') {
    throw new ApiError(409, 'Booking is already cancelled.', 'ALREADY_CANCELLED');
  }
  if (booking.bookingStatus === 'checked_out') {
    throw new ApiError(400, 'Completed check-out bookings cannot be cancelled.', 'CANNOT_CANCEL_COMPLETED');
  }

  const previousState = {
    bookingStatus: booking.bookingStatus,
    paymentStatus: booking.paymentStatus
  };

  const settings = await getPropertySettings(booking.propertyId);
  const freeCancelHours = Number(settings?.bookingConfig?.freeCancellationHours ?? 24);
  const hoursUntilCheckIn = (booking.checkInDate.getTime() - Date.now()) / (1000 * 60 * 60);

  let refundAmount = 0;
  let cancellationFee = 0;
  let refundStatus = 'not_applicable';

  if (booking.paymentStatus === 'paid') {
    if (cancelledBy === 'admin' || hoursUntilCheckIn >= freeCancelHours) {
      refundAmount = booking.totalAmount;
      refundStatus = 'pending';
    } else {
      cancellationFee = Math.round(booking.totalAmount * 0.2);
      refundAmount = Math.max(0, booking.totalAmount - cancellationFee);
      refundStatus = refundAmount > 0 ? 'pending' : 'not_applicable';
    }
  }

  booking.bookingStatus = 'cancelled';
  booking.holdExpiresAt = null;
  booking.cancellationDetails = {
    cancelledAt: new Date(),
    cancelledBy,
    reason,
    refundAmount
  };
  await booking.save();

  // Release room inventory immediately
  await RoomNightLock.deleteMany({ booking: booking._id });

  const cancellationRecord = await CancellationRecord.findOneAndUpdate(
    { booking: booking._id },
    {
      propertyId: booking.propertyId,
      booking: booking._id,
      customer: booking.customer,
      cancelledBy,
      cancelledByUser: cancelledByUser?._id || null,
      reason,
      cancellationFee,
      refundAmount,
      refundStatus,
      processedAt: new Date()
    },
    { upsert: true, new: true }
  );

  // Mark payment refund pending if paid
  if (booking.paymentStatus === 'paid' && refundAmount > 0) {
    await Payment.updateMany(
      { booking: booking._id, paymentStatus: 'captured' },
      { $set: { refundStatus: 'initiated', refundAmount } }
    );
  }

  await recordAuditLog({
    propertyId: booking.propertyId,
    actor: cancelledByUser?._id || null,
    actorRole: cancelledByUser?.role || cancelledBy,
    action: 'BOOKING_CANCELLED',
    entityType: 'Booking',
    entityId: booking._id,
    beforeState: previousState,
    afterState: {
      bookingStatus: booking.bookingStatus,
      reason,
      refundAmount
    }
  });

  return { booking, cancellationRecord };
};

export const rescheduleBooking = async ({
  bookingId,
  newCheckIn,
  newCheckOut,
  adminUser
}) => {
  const booking = await Booking.findById(bookingId);
  if (!booking) {
    throw new ApiError(404, 'Booking not found.', 'BOOKING_NOT_FOUND');
  }
  if (['cancelled', 'checked_out', 'expired'].includes(booking.bookingStatus)) {
    throw new ApiError(400, `Cannot reschedule a ${booking.bookingStatus} booking.`, 'INVALID_BOOKING_STATUS');
  }

  const dateCheck = validateDateRange(newCheckIn, newCheckOut, { allowPast: true });
  if (!dateCheck.valid) {
    throw new ApiError(400, dateCheck.message, 'INVALID_DATE_RANGE');
  }

  await releaseExpiredHolds(booking.propertyId);

  const roomIds = booking.rooms.map((r) => r.room);
  const { checkInDate, checkOutDate, nights, nightKeys } = dateCheck;

  // Check if any OTHER booking holds locks on these rooms/dates
  const conflicts = await RoomNightLock.find({
    room: { $in: roomIds },
    nightDate: { $in: nightKeys },
    booking: { $ne: booking._id }
  }).lean();

  if (conflicts.length > 0) {
    throw new ApiError(
      409,
      'One or more rooms are already reserved for the rescheduled dates.',
      'ROOM_ALREADY_RESERVED'
    );
  }

  const blocks = await RoomBlock.find({
    propertyId: booking.propertyId,
    room: { $in: roomIds },
    isActive: true,
    startDate: { $lt: checkOutDate },
    endDate: { $gt: checkInDate }
  }).lean();

  if (blocks.length > 0) {
    throw new ApiError(409, 'Selected dates overlap with a maintenance block.', 'ROOM_BLOCKED');
  }

  const rooms = await Room.find({ _id: { $in: roomIds } }).lean();
  const settings = await getPropertySettings(booking.propertyId);
  const quote = await calculateStayPricing({
    propertyId: booking.propertyId,
    rooms,
    checkInDate,
    checkOutDate,
    settings
  });

  const beforeState = {
    checkInDate: formatUTCDateOnly(booking.checkInDate),
    checkOutDate: formatUTCDateOnly(booking.checkOutDate),
    totalAmount: booking.totalAmount
  };

  // Replace RoomNightLock entries atomically
  await RoomNightLock.deleteMany({ booking: booking._id });

  const lockStatus = booking.bookingStatus === 'pending_payment' ? 'hold' : 'confirmed';
  const lockDocs = [];
  for (const roomId of roomIds) {
    for (const nightDate of nightKeys) {
      lockDocs.push({
        propertyId: booking.propertyId,
        room: roomId,
        nightDate,
        booking: booking._id,
        status: lockStatus,
        holdExpiresAt: lockStatus === 'hold' ? booking.holdExpiresAt : null
      });
    }
  }

  await RoomNightLock.insertMany(lockDocs, { ordered: true });

  booking.checkInDate = checkInDate;
  booking.checkOutDate = checkOutDate;
  booking.nights = nights;
  booking.rooms = quote.roomQuotes;
  booking.bookingAmount = quote.bookingAmount;
  booking.taxAmount = quote.taxAmount;
  booking.discountAmount = quote.discountAmount;
  booking.additionalCharges = quote.additionalCharges;
  booking.totalAmount = quote.totalAmount;
  booking.pricingBreakdown = quote.pricingBreakdown;
  await booking.save();

  await recordAuditLog({
    propertyId: booking.propertyId,
    actor: adminUser?._id || null,
    actorRole: adminUser?.role || 'admin',
    action: 'BOOKING_RESCHEDULED',
    entityType: 'Booking',
    entityId: booking._id,
    beforeState,
    afterState: {
      checkInDate: newCheckIn,
      checkOutDate: newCheckOut,
      totalAmount: booking.totalAmount
    }
  });

  return Booking.findById(booking._id).populate('customer').populate('rooms.room').lean();
};
