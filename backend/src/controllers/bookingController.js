import crypto from 'crypto';
import env from '../config/env.js';
import { Booking, Customer, Payment, Room } from '../models/index.js';
import { ApiError, asyncHandler } from '../utils/ApiError.js';
import {
  cancelBooking,
  confirmBookingAfterPayment,
  createBooking
} from '../services/bookingService.js';
import { calculateStayPricing } from '../services/pricingService.js';
import { getPropertySettings, resolveProperty } from '../services/propertyService.js';
import { validateDateRange } from '../utils/dateUtils.js';
import {
  createGatewayOrder,
  getRazorpayMode,
  isRazorpayConfigured,
  verifyPaymentSignature
} from '../integrations/payments/razorpayService.js';
import { queueBookingWhatsAppNotification } from '../integrations/whatsapp/whatsappService.js';

export const getBookingQuote = asyncHandler(async (req, res) => {
  const property = await resolveProperty(req.headers['x-property-slug']);
  const { roomIds, checkIn, checkOut } = req.body;
  const dateCheck = validateDateRange(checkIn, checkOut);
  if (!dateCheck.valid) {
    throw new ApiError(400, dateCheck.message, 'INVALID_DATE_RANGE');
  }
  const rooms = await Room.find({
    _id: { $in: roomIds },
    propertyId: property._id,
    isActive: true
  }).lean();

  if (rooms.length === 0) {
    throw new ApiError(404, 'Selected rooms not found.', 'ROOM_NOT_FOUND');
  }

  const settings = await getPropertySettings(property._id);
  const quote = await calculateStayPricing({
    propertyId: property._id,
    rooms,
    checkInDate: dateCheck.checkInDate,
    checkOutDate: dateCheck.checkOutDate,
    settings
  });

  res.json({ success: true, data: quote });
});

export const createCustomerBooking = asyncHandler(async (req, res) => {
  const property = await resolveProperty(req.headers['x-property-slug']);
  const {
    roomIds,
    checkIn,
    checkOut,
    guestCount,
    guest,
    specialRequests,
    idPolicyAccepted,
    whatsappOptIn,
    language,
    idempotencyKey
  } = req.body;

  const booking = await createBooking({
    propertyId: property._id,
    roomIds,
    checkIn,
    checkOut,
    guestCount,
    guest,
    specialRequests,
    idPolicyAccepted,
    whatsappOptIn,
    language,
    bookingSource: 'web',
    idempotencyKey
  });

  res.status(201).json({
    success: true,
    data: {
      booking,
      paymentGatewayConfigured: isRazorpayConfigured(),
      paymentGatewayMode: getRazorpayMode()
    }
  });
});

export const createPaymentOrder = asyncHandler(async (req, res) => {
  const { bookingId } = req.body;
  const booking = await Booking.findById(bookingId).populate('customer').lean();

  if (!booking) {
    throw new ApiError(404, 'Booking not found.', 'BOOKING_NOT_FOUND');
  }
  if (booking.paymentStatus === 'paid' || booking.bookingStatus === 'confirmed') {
    throw new ApiError(409, 'Booking has already been paid.', 'ALREADY_PAID');
  }
  if (['cancelled', 'expired'].includes(booking.bookingStatus)) {
    throw new ApiError(409, 'This booking hold has expired or was cancelled.', 'BOOKING_INACTIVE');
  }
  if (booking.holdExpiresAt && new Date(booking.holdExpiresAt) <= new Date()) {
    throw new ApiError(409, 'Your reservation hold has expired. Please start a new search.', 'HOLD_EXPIRED');
  }

  const order = await createGatewayOrder({
    amountInRupees: booking.totalAmount,
    currency: booking.currency || 'INR',
    receipt: booking.bookingReference,
    notes: {
      bookingId: String(booking._id),
      bookingReference: booking.bookingReference
    }
  });

  const paymentReference = `PAY-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;

  await Payment.create({
    propertyId: booking.propertyId,
    paymentReference,
    booking: booking._id,
    gateway: 'razorpay',
    gatewayOrderId: order.id,
    amount: booking.totalAmount,
    currency: booking.currency || 'INR',
    paymentStatus: 'created'
  });

  res.json({
    success: true,
    data: {
      keyId: env.RAZORPAY_KEY_ID,
      mode: getRazorpayMode(),
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      bookingReference: booking.bookingReference,
      prefill: {
        name: booking.customer?.fullName || '',
        email: booking.customer?.email || '',
        contact: booking.customer?.phone || ''
      }
    }
  });
});

export const verifyCustomerPayment = asyncHandler(async (req, res) => {
  const { bookingId, razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;

  const isValid = verifyPaymentSignature({
    orderId: razorpay_order_id,
    paymentId: razorpay_payment_id,
    signature: razorpay_signature
  });

  if (!isValid) {
    throw new ApiError(400, 'Payment signature verification failed.', 'INVALID_PAYMENT_SIGNATURE');
  }

  const payment = await Payment.findOne({ gatewayOrderId: razorpay_order_id });
  if (!payment) {
    throw new ApiError(404, 'Payment order record not found.', 'PAYMENT_RECORD_NOT_FOUND');
  }

  if (payment.paymentStatus !== 'captured') {
    payment.gatewayPaymentId = razorpay_payment_id;
    payment.gatewaySignature = razorpay_signature;
    payment.paymentStatus = 'captured';
    payment.paidAt = new Date();
    await payment.save();
  }

  await confirmBookingAfterPayment({
    bookingId: bookingId || payment.booking,
    paymentId: payment._id
  });

  // Non-blocking WhatsApp automation
  queueBookingWhatsAppNotification({
    bookingId: payment.booking,
    category: 'booking_confirmation'
  }).catch(() => {});

  const confirmedBooking = await Booking.findById(payment.booking)
    .populate('customer')
    .populate('rooms.room')
    .lean();

  res.json({
    success: true,
    data: {
      booking: confirmedBooking,
      payment: {
        paymentReference: payment.paymentReference,
        gatewayPaymentId: payment.gatewayPaymentId,
        paymentStatus: payment.paymentStatus,
        amount: payment.amount
      }
    }
  });
});

export const lookupBooking = asyncHandler(async (req, res) => {
  const property = await resolveProperty(req.headers['x-property-slug']);
  const { bookingReference, phone } = req.query;
  const cleanPhone = String(phone || '').replace(/\s+/g, '');

  const customer = await Customer.findOne({ propertyId: property._id, phone: cleanPhone }).lean();
  if (!customer) {
    throw new ApiError(404, 'No booking found for the provided reference and mobile number.', 'BOOKING_NOT_FOUND');
  }

  const booking = await Booking.findOne({
    propertyId: property._id,
    bookingReference: String(bookingReference).toUpperCase().trim(),
    customer: customer._id
  })
    .populate('customer')
    .populate('rooms.room')
    .lean();

  if (!booking) {
    throw new ApiError(404, 'No booking found for the provided reference and mobile number.', 'BOOKING_NOT_FOUND');
  }

  const payment = await Payment.findOne({ booking: booking._id }).sort({ createdAt: -1 }).lean();

  res.json({
    success: true,
    data: { booking, payment }
  });
});

export const cancelCustomerBooking = asyncHandler(async (req, res) => {
  const property = await resolveProperty(req.headers['x-property-slug']);
  const { bookingReference, phone, reason } = req.body;
  const cleanPhone = String(phone).replace(/\s+/g, '');

  const customer = await Customer.findOne({ propertyId: property._id, phone: cleanPhone }).lean();
  if (!customer) {
    throw new ApiError(404, 'Booking not found for this mobile number.', 'BOOKING_NOT_FOUND');
  }

  const booking = await Booking.findOne({
    propertyId: property._id,
    bookingReference: String(bookingReference).toUpperCase().trim(),
    customer: customer._id
  }).lean();

  if (!booking) {
    throw new ApiError(404, 'Booking not found.', 'BOOKING_NOT_FOUND');
  }

  const result = await cancelBooking({
    bookingId: booking._id,
    cancelledBy: 'customer',
    reason
  });

  queueBookingWhatsAppNotification({
    bookingId: booking._id,
    category: 'booking_cancellation',
    extra: { statusOverride: 'CANCELLED' }
  }).catch(() => {});

  res.json({
    success: true,
    data: result
  });
});
