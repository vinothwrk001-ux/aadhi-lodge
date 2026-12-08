import {
  AuditLog,
  Booking,
  Customer,
  Notification,
  Payment,
  RoomNightLock
} from '../models/index.js';
import { ApiError, asyncHandler } from '../utils/ApiError.js';
import { addDaysUTC, getTodayIST, parseISODateOnly } from '../utils/dateUtils.js';
import {
  cancelBooking,
  createBooking,
  rescheduleBooking
} from '../services/bookingService.js';
import { recordAuditLog } from '../services/auditService.js';
import {
  dispatchWhatsAppNotification,
  queueBookingWhatsAppNotification
} from '../integrations/whatsapp/whatsappService.js';

export const listAdminBookings = asyncHandler(async (req, res) => {
  const { filter, status, search, fromDate, toDate, page = 1, limit = 20 } = req.query;
  const query = { propertyId: req.propertyId };

  const todayDate = parseISODateOnly(getTodayIST());
  const tomorrowDate = addDaysUTC(todayDate, 1);
  const dayAfterDate = addDaysUTC(todayDate, 2);

  if (filter === 'today') {
    query.checkInDate = { $gte: todayDate, $lt: tomorrowDate };
  } else if (filter === 'tomorrow') {
    query.checkInDate = { $gte: tomorrowDate, $lt: dayAfterDate };
  } else if (filter === 'upcoming') {
    query.checkInDate = { $gte: todayDate };
    query.bookingStatus = { $in: ['confirmed', 'pending_approval'] };
  } else if (filter === 'completed') {
    query.bookingStatus = 'checked_out';
  } else if (filter === 'cancelled') {
    query.bookingStatus = 'cancelled';
  } else if (filter === 'pending') {
    query.bookingStatus = { $in: ['pending_payment', 'pending_approval'] };
  } else if (fromDate && toDate) {
    const start = parseISODateOnly(fromDate);
    const end = parseISODateOnly(toDate);
    if (start && end) {
      query.checkInDate = { $gte: start, $lte: end };
    }
  }

  if (status) {
    query.bookingStatus = status;
  }

  if (search) {
    const regex = new RegExp(String(search).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    const matchingCustomers = await Customer.find({
      propertyId: req.propertyId,
      $or: [{ fullName: regex }, { phone: regex }, { email: regex }]
    })
      .select('_id')
      .lean();
    const customerIds = matchingCustomers.map((c) => c._id);
    query.$or = [{ bookingReference: regex }, { customer: { $in: customerIds } }];
  }

  const pageNum = Math.max(1, Number(page));
  const limitNum = Math.min(100, Math.max(1, Number(limit)));

  const [bookings, total] = await Promise.all([
    Booking.find(query)
      .populate('customer')
      .populate('rooms.room', 'roomNumber roomName floor')
      .sort({ createdAt: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum)
      .lean(),
    Booking.countDocuments(query)
  ]);

  res.json({
    success: true,
    data: {
      bookings,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum)
      }
    }
  });
});

export const getAdminBookingDetail = asyncHandler(async (req, res) => {
  const booking = await Booking.findOne({ _id: req.params.id, propertyId: req.propertyId })
    .populate('customer')
    .populate('rooms.room')
    .lean();

  if (!booking) {
    throw new ApiError(404, 'Booking not found.', 'BOOKING_NOT_FOUND');
  }

  const [payments, notifications, auditLogs] = await Promise.all([
    Payment.find({ booking: booking._id }).sort({ createdAt: -1 }).lean(),
    Notification.find({ booking: booking._id }).sort({ createdAt: -1 }).lean(),
    AuditLog.find({ entityType: 'Booking', entityId: String(booking._id) })
      .populate('actor', 'name email role')
      .sort({ createdAt: -1 })
      .lean()
  ]);

  res.json({
    success: true,
    data: { booking, payments, notifications, auditLogs }
  });
});

export const createAdminBooking = asyncHandler(async (req, res) => {
  const booking = await createBooking({
    propertyId: req.propertyId,
    roomIds: req.body.roomIds,
    checkIn: req.body.checkIn,
    checkOut: req.body.checkOut,
    guestCount: req.body.guestCount,
    guest: req.body.guest,
    specialRequests: req.body.specialRequests || '',
    idPolicyAccepted: true,
    whatsappOptIn: Boolean(req.body.whatsappOptIn),
    language: req.body.language || 'en',
    bookingSource: req.body.bookingSource || 'admin',
    actor: req.user
  });

  if (req.body.markPaid) {
    await Booking.updateOne({ _id: booking._id }, { $set: { paymentStatus: 'paid' } });
    await Payment.create({
      propertyId: req.propertyId,
      paymentReference: `PAY-ADM-${Date.now()}`,
      booking: booking._id,
      gateway: req.body.paymentMethod || 'cash',
      method: req.body.paymentMethod || 'cash',
      amount: booking.totalAmount,
      currency: booking.currency || 'INR',
      paymentStatus: 'captured',
      paidAt: new Date()
    });
  }

  queueBookingWhatsAppNotification({
    bookingId: booking._id,
    category: 'booking_confirmation'
  }).catch(() => {});

  const refreshed = await Booking.findById(booking._id)
    .populate('customer')
    .populate('rooms.room')
    .lean();

  res.status(201).json({ success: true, data: { booking: refreshed } });
});

export const updateBookingStatus = asyncHandler(async (req, res) => {
  const { action } = req.body;
  const booking = await Booking.findOne({ _id: req.params.id, propertyId: req.propertyId });
  if (!booking) {
    throw new ApiError(404, 'Booking not found.', 'BOOKING_NOT_FOUND');
  }

  const beforeState = { bookingStatus: booking.bookingStatus };

  if (action === 'approve') {
    booking.bookingStatus = 'confirmed';
    await RoomNightLock.updateMany(
      { booking: booking._id },
      { $set: { status: 'confirmed', holdExpiresAt: null } }
    );
  } else if (action === 'check_in') {
    if (!['confirmed', 'pending_approval'].includes(booking.bookingStatus)) {
      throw new ApiError(400, 'Only confirmed bookings can be checked in.', 'INVALID_STATE');
    }
    booking.bookingStatus = 'checked_in';
    booking.checkedInAt = new Date();
  } else if (action === 'check_out') {
    if (booking.bookingStatus !== 'checked_in') {
      throw new ApiError(400, 'Guest must be checked in before check-out.', 'INVALID_STATE');
    }
    booking.bookingStatus = 'checked_out';
    booking.checkedOutAt = new Date();
  } else if (action === 'mark_paid') {
    booking.paymentStatus = 'paid';
    if (booking.bookingStatus === 'pending_payment') {
      booking.bookingStatus = 'confirmed';
      booking.holdExpiresAt = null;
      await RoomNightLock.updateMany(
        { booking: booking._id },
        { $set: { status: 'confirmed', holdExpiresAt: null } }
      );
    }
    await Payment.create({
      propertyId: req.propertyId,
      paymentReference: `PAY-DESK-${Date.now()}`,
      booking: booking._id,
      gateway: req.body.method || 'cash',
      method: req.body.method || 'cash',
      amount: booking.totalAmount,
      currency: booking.currency || 'INR',
      paymentStatus: 'captured',
      paidAt: new Date()
    });
  } else {
    throw new ApiError(400, 'Unsupported booking status action.', 'INVALID_ACTION');
  }

  await booking.save();

  await recordAuditLog({
    propertyId: req.propertyId,
    actor: req.user._id,
    actorRole: req.user.role,
    action: `BOOKING_${action.toUpperCase()}`,
    entityType: 'Booking',
    entityId: booking._id,
    beforeState,
    afterState: { bookingStatus: booking.bookingStatus, paymentStatus: booking.paymentStatus }
  });

  if (action === 'approve' || action === 'mark_paid') {
    queueBookingWhatsAppNotification({
      bookingId: booking._id,
      category: 'booking_confirmation'
    }).catch(() => {});
  }

  res.json({ success: true, data: { booking } });
});

export const adminCancelBooking = asyncHandler(async (req, res) => {
  const result = await cancelBooking({
    bookingId: req.params.id,
    cancelledBy: 'admin',
    cancelledByUser: req.user,
    reason: req.body.reason
  });

  queueBookingWhatsAppNotification({
    bookingId: req.params.id,
    category: 'booking_cancellation',
    extra: { statusOverride: 'CANCELLED BY MANAGEMENT' }
  }).catch(() => {});

  res.json({ success: true, data: result });
});

export const adminRescheduleBooking = asyncHandler(async (req, res) => {
  const booking = await rescheduleBooking({
    bookingId: req.params.id,
    newCheckIn: req.body.checkIn,
    newCheckOut: req.body.checkOut,
    adminUser: req.user
  });
  res.json({ success: true, data: { booking } });
});

export const listCustomers = asyncHandler(async (req, res) => {
  const { search = '', page = 1, limit = 25 } = req.query;
  const query = { propertyId: req.propertyId };
  if (search) {
    const regex = new RegExp(String(search).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    query.$or = [{ fullName: regex }, { phone: regex }, { email: regex }];
  }

  const pageNum = Math.max(1, Number(page));
  const limitNum = Math.min(100, Math.max(1, Number(limit)));

  const [customers, total] = await Promise.all([
    Customer.find(query)
      .sort({ lastBookingAt: -1, createdAt: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum)
      .lean(),
    Customer.countDocuments(query)
  ]);

  res.json({
    success: true,
    data: {
      customers,
      pagination: { page: pageNum, limit: limitNum, total, totalPages: Math.ceil(total / limitNum) }
    }
  });
});

export const getCustomerHistory = asyncHandler(async (req, res) => {
  const customer = await Customer.findOne({
    _id: req.params.id,
    propertyId: req.propertyId
  }).lean();
  if (!customer) {
    throw new ApiError(404, 'Customer not found.', 'CUSTOMER_NOT_FOUND');
  }

  const bookings = await Booking.find({ propertyId: req.propertyId, customer: customer._id })
    .populate('rooms.room', 'roomNumber roomName')
    .sort({ createdAt: -1 })
    .lean();

  res.json({ success: true, data: { customer, bookings } });
});

export const listNotificationLogs = asyncHandler(async (req, res) => {
  const { status, category, page = 1, limit = 30 } = req.query;
  const query = { propertyId: req.propertyId };
  if (status) query.deliveryStatus = status;
  if (category) query.messageCategory = category;

  const pageNum = Math.max(1, Number(page));
  const limitNum = Math.min(100, Math.max(1, Number(limit)));

  const [notifications, total] = await Promise.all([
    Notification.find(query)
      .populate('customer', 'fullName phone')
      .populate('booking', 'bookingReference')
      .sort({ createdAt: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum)
      .lean(),
    Notification.countDocuments(query)
  ]);

  res.json({
    success: true,
    data: {
      notifications,
      pagination: { page: pageNum, limit: limitNum, total, totalPages: Math.ceil(total / limitNum) }
    }
  });
});

export const sendOrRetryWhatsAppNotification = asyncHandler(async (req, res) => {
  const { notificationId, bookingId, category = 'booking_confirmation' } = req.body;

  let notification;
  if (notificationId) {
    notification = await dispatchWhatsAppNotification(notificationId);
  } else if (bookingId) {
    notification = await queueBookingWhatsAppNotification({
      bookingId,
      category,
      ignoreOptIn: true
    });
  } else {
    throw new ApiError(400, 'Provide notificationId or bookingId.', 'INVALID_REQUEST');
  }

  res.json({ success: true, data: { notification } });
});
