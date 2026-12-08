import { Booking, Room, RoomBlock, RoomNightLock } from '../models/index.js';
import { ApiError } from '../utils/ApiError.js';
import { validateDateRange } from '../utils/dateUtils.js';
import { calculateStayPricing } from './pricingService.js';
import { getPropertySettings } from './propertyService.js';

/**
 * Releases expired pending_payment holds and removes their RoomNightLock entries.
 * Safe to invoke before availability checks and booking allocation.
 */
export const releaseExpiredHolds = async (propertyId = null) => {
  const now = new Date();
  const filter = {
    bookingStatus: 'pending_payment',
    holdExpiresAt: { $ne: null, $lte: now }
  };
  if (propertyId) {
    filter.propertyId = propertyId;
  }

  const expiredBookings = await Booking.find(filter).select('_id').lean();
  if (expiredBookings.length === 0) {
    return 0;
  }

  const expiredIds = expiredBookings.map((b) => b._id);

  await Booking.updateMany(
    { _id: { $in: expiredIds }, bookingStatus: 'pending_payment' },
    {
      $set: {
        bookingStatus: 'expired',
        paymentStatus: 'failed'
      },
      $unset: { idempotencyKey: '' }
    }
  );

  await RoomNightLock.deleteMany({ booking: { $in: expiredIds } });
  return expiredIds.length;
};

/**
 * Computes real-time room availability for [checkIn, checkOut) against:
 * 1. Room active & availabilityStatus ('available' vs 'maintenance'/'inactive')
 * 2. RoomBlocks overlapping [checkIn, checkOut)
 * 3. RoomNightLocks (confirmed bookings + active non-expired payment holds)
 */
export const checkAvailability = async ({
  propertyId,
  checkIn,
  checkOut,
  guests = 1,
  roomsRequested = 1,
  allowPast = false
}) => {
  const dateCheck = validateDateRange(checkIn, checkOut, { allowPast });
  if (!dateCheck.valid) {
    throw new ApiError(400, dateCheck.message, 'INVALID_DATE_RANGE');
  }

  await releaseExpiredHolds(propertyId);

  const settings = await getPropertySettings(propertyId);
  const { checkInDate, checkOutDate, nights, nightKeys } = dateCheck;

  const [rooms, locks, blocks] = await Promise.all([
    Room.find({ propertyId, isActive: true })
      .populate('category', 'name slug')
      .sort({ displayOrder: 1, roomNumber: 1 })
      .lean(),
    RoomNightLock.find({
      propertyId,
      nightDate: { $in: nightKeys },
      $or: [{ status: 'confirmed' }, { holdExpiresAt: { $gt: new Date() } }]
    })
      .select('room nightDate status')
      .lean(),
    RoomBlock.find({
      propertyId,
      isActive: true,
      startDate: { $lt: checkOutDate },
      endDate: { $gt: checkInDate }
    })
      .select('room blockType reason startDate endDate')
      .lean()
  ]);

  const lockedRoomIds = new Set(locks.map((l) => String(l.room)));
  const blockedRoomMap = new Map();
  for (const blk of blocks) {
    blockedRoomMap.set(String(blk.room), blk);
  }

  const availableRooms = [];
  const unavailableRooms = [];

  for (const room of rooms) {
    const idStr = String(room._id);
    const quote = await calculateStayPricing({
      propertyId,
      rooms: [room],
      checkInDate,
      checkOutDate,
      settings
    });

    const enrichedRoom = {
      ...room,
      quote: {
        nights: quote.nights,
        pricePerNight: quote.roomQuotes[0]?.pricePerNight || 0,
        bookingAmount: quote.bookingAmount,
        taxAmount: quote.taxAmount,
        discountAmount: quote.discountAmount,
        additionalCharges: quote.additionalCharges,
        totalAmount: quote.totalAmount,
        currency: quote.currency
      }
    };

    if (room.availabilityStatus !== 'available') {
      unavailableRooms.push({
        ...enrichedRoom,
        unavailableReason: room.availabilityStatus === 'maintenance' ? 'maintenance' : 'inactive'
      });
      continue;
    }

    if (blockedRoomMap.has(idStr)) {
      const blk = blockedRoomMap.get(idStr);
      unavailableRooms.push({
        ...enrichedRoom,
        unavailableReason: blk.blockType || 'blocked',
        blockReason: blk.reason || ''
      });
      continue;
    }

    if (lockedRoomIds.has(idStr)) {
      unavailableRooms.push({
        ...enrichedRoom,
        unavailableReason: 'reserved'
      });
      continue;
    }

    availableRooms.push(enrichedRoom);
  }

  const totalAvailableCapacity = availableRooms.reduce((sum, r) => sum + (r.maxGuests || 0), 0);
  const canAccommodate =
    availableRooms.length >= roomsRequested && totalAvailableCapacity >= guests;

  return {
    checkIn,
    checkOut,
    nights,
    guests,
    roomsRequested,
    canAccommodate,
    availableCount: availableRooms.length,
    unavailableCount: unavailableRooms.length,
    availableRooms,
    unavailableRooms
  };
};
