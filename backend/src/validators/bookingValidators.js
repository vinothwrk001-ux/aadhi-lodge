import { z } from 'zod';

const dateString = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Expected YYYY-MM-DD date format.');

export const availabilityQuerySchema = z.object({
  checkIn: dateString,
  checkOut: dateString,
  guests: z.coerce.number().int().min(1).max(36).default(1),
  rooms: z.coerce.number().int().min(1).max(9).default(1)
});

export const createBookingSchema = z.object({
  roomIds: z.array(z.string().min(12)).min(1, 'Select at least one room.').max(9),
  checkIn: dateString,
  checkOut: dateString,
  guestCount: z.coerce.number().int().min(1).max(36),
  guest: z.object({
    fullName: z.string().trim().min(2, 'Full name is required.').max(120),
    phone: z.string().trim().min(10, 'Valid mobile number is required.').max(18),
    whatsappNumber: z.string().trim().max(18).optional().default(''),
    email: z.string().trim().email('Valid email address is required.').or(z.literal('')).optional().default(''),
    idPolicyReference: z.string().trim().max(80).optional().default('')
  }),
  specialRequests: z.string().trim().max(500).optional().default(''),
  idPolicyAccepted: z.literal(true, {
    errorMap: () => ({ message: 'Identity verification policy acknowledgement is required.' })
  }),
  whatsappOptIn: z.boolean().optional().default(false),
  language: z.enum(['en', 'ta']).optional().default('en'),
  idempotencyKey: z.string().trim().max(120).optional()
});

export const bookingLookupSchema = z.object({
  bookingReference: z.string().trim().min(5, 'Booking reference is required.'),
  phone: z.string().trim().min(10, 'Registered mobile number is required.')
});

export const customerCancelSchema = z.object({
  bookingReference: z.string().trim().min(5),
  phone: z.string().trim().min(10),
  reason: z.string().trim().max(300).optional().default('Guest requested cancellation')
});

export const createPaymentOrderSchema = z.object({
  bookingId: z.string().min(12)
});

export const verifyPaymentSchema = z.object({
  bookingId: z.string().min(12),
  razorpay_order_id: z.string().min(5),
  razorpay_payment_id: z.string().min(5),
  razorpay_signature: z.string().min(10)
});
