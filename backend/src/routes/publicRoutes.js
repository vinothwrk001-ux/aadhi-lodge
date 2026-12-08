import { Router } from 'express';
import {
  getAvailability,
  getPublicRoomById,
  getPublicRooms,
  getPublicSiteData
} from '../controllers/publicController.js';
import {
  cancelCustomerBooking,
  createCustomerBooking,
  createPaymentOrder,
  getBookingQuote,
  lookupBooking,
  verifyCustomerPayment
} from '../controllers/bookingController.js';
import { bookingLimiter } from '../middleware/rateLimitMiddleware.js';
import { validate } from '../middleware/validateMiddleware.js';
import {
  availabilityQuerySchema,
  bookingLookupSchema,
  createBookingSchema,
  createPaymentOrderSchema,
  customerCancelSchema,
  verifyPaymentSchema
} from '../validators/bookingValidators.js';

const router = Router();

router.get('/site', getPublicSiteData);
router.get('/rooms', getPublicRooms);
router.get('/rooms/:id', getPublicRoomById);
router.get('/availability', validate(availabilityQuerySchema, 'query'), getAvailability);

router.post('/bookings/quote', getBookingQuote);
router.post('/bookings', bookingLimiter, validate(createBookingSchema), createCustomerBooking);
router.get('/bookings/lookup', validate(bookingLookupSchema, 'query'), lookupBooking);
router.post('/bookings/cancel', bookingLimiter, validate(customerCancelSchema), cancelCustomerBooking);

router.post('/payments/create-order', bookingLimiter, validate(createPaymentOrderSchema), createPaymentOrder);
router.post('/payments/verify', bookingLimiter, validate(verifyPaymentSchema), verifyCustomerPayment);

export default router;
