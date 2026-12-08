import { Router } from 'express';
import { getDashboardOverview } from '../controllers/adminDashboardController.js';
import {
  createPricingRule,
  createRoom,
  createRoomBlock,
  deleteOrDeactivateRoom,
  deletePricingRule,
  listAdminRooms,
  listPricingRules,
  removeRoomBlock,
  removeRoomImage,
  updatePricingRule,
  updateRoom,
  uploadRoomImages
} from '../controllers/adminRoomController.js';
import {
  adminCancelBooking,
  adminRescheduleBooking,
  createAdminBooking,
  getAdminBookingDetail,
  getCustomerHistory,
  listAdminBookings,
  listCustomers,
  listNotificationLogs,
  sendOrRetryWhatsAppNotification,
  updateBookingStatus
} from '../controllers/adminBookingController.js';
import { generateReport } from '../controllers/adminReportController.js';
import {
  createGalleryItem,
  deleteGalleryItem,
  getAdminSettings,
  listAdminGallery,
  listAuditLogs,
  updateAdminSettings,
  uploadSiteAsset,
  verifyRazorpayIntegration
} from '../controllers/adminSettingsController.js';
import { authenticate, authorizeRoles } from '../middleware/authMiddleware.js';
import { imageUpload } from '../middleware/uploadMiddleware.js';
import { validate } from '../middleware/validateMiddleware.js';
import {
  adminCancelBookingSchema,
  galleryItemSchema,
  pricingRuleSchema,
  rescheduleSchema,
  roomBlockSchema,
  roomSchema
} from '../validators/adminValidators.js';

const router = Router();

router.use(authenticate);

// Dashboard
router.get(
  '/dashboard',
  authorizeRoles('super_admin', 'admin', 'manager', 'staff'),
  getDashboardOverview
);

// Rooms & Maintenance Blocks
router.get('/rooms', authorizeRoles('super_admin', 'admin', 'manager', 'staff'), listAdminRooms);
router.post('/rooms', authorizeRoles('super_admin', 'admin'), validate(roomSchema), createRoom);
router.patch('/rooms/:id', authorizeRoles('super_admin', 'admin', 'manager'), validate(roomSchema.partial()), updateRoom);
router.delete('/rooms/:id', authorizeRoles('super_admin', 'admin'), deleteOrDeactivateRoom);
router.post(
  '/rooms/:id/images',
  authorizeRoles('super_admin', 'admin', 'manager'),
  imageUpload.array('images', 6),
  uploadRoomImages
);
router.delete(
  '/rooms/:id/images/:imageId',
  authorizeRoles('super_admin', 'admin', 'manager'),
  removeRoomImage
);

router.post('/rooms/blocks', authorizeRoles('super_admin', 'admin', 'manager'), validate(roomBlockSchema), createRoomBlock);
router.delete('/rooms/blocks/:blockId', authorizeRoles('super_admin', 'admin', 'manager'), removeRoomBlock);

// Pricing Rules
router.get('/pricing-rules', authorizeRoles('super_admin', 'admin', 'manager'), listPricingRules);
router.post('/pricing-rules', authorizeRoles('super_admin', 'admin'), validate(pricingRuleSchema), createPricingRule);
router.patch('/pricing-rules/:id', authorizeRoles('super_admin', 'admin'), validate(pricingRuleSchema.partial()), updatePricingRule);
router.delete('/pricing-rules/:id', authorizeRoles('super_admin', 'admin'), deletePricingRule);

// Bookings
router.get('/bookings', authorizeRoles('super_admin', 'admin', 'manager', 'staff'), listAdminBookings);
router.post('/bookings', authorizeRoles('super_admin', 'admin', 'manager', 'staff'), createAdminBooking);
router.get('/bookings/:id', authorizeRoles('super_admin', 'admin', 'manager', 'staff'), getAdminBookingDetail);
router.patch('/bookings/:id/status', authorizeRoles('super_admin', 'admin', 'manager', 'staff'), updateBookingStatus);
router.post(
  '/bookings/:id/cancel',
  authorizeRoles('super_admin', 'admin', 'manager'),
  validate(adminCancelBookingSchema),
  adminCancelBooking
);
router.post(
  '/bookings/:id/reschedule',
  authorizeRoles('super_admin', 'admin', 'manager'),
  validate(rescheduleSchema),
  adminRescheduleBooking
);

// Customers
router.get('/customers', authorizeRoles('super_admin', 'admin', 'manager', 'staff'), listCustomers);
router.get('/customers/:id', authorizeRoles('super_admin', 'admin', 'manager', 'staff'), getCustomerHistory);

// WhatsApp & Notifications
router.get('/whatsapp/logs', authorizeRoles('super_admin', 'admin', 'manager', 'staff'), listNotificationLogs);
router.post('/whatsapp/send', authorizeRoles('super_admin', 'admin', 'manager'), sendOrRetryWhatsAppNotification);

// Reports
router.get('/reports', authorizeRoles('super_admin', 'admin', 'manager'), generateReport);

// Settings, Gallery & Audit Logs
router.get('/settings', authorizeRoles('super_admin', 'admin', 'manager'), getAdminSettings);
router.patch('/settings', authorizeRoles('super_admin', 'admin'), updateAdminSettings);
router.post('/settings/upload', authorizeRoles('super_admin', 'admin'), imageUpload.single('image'), uploadSiteAsset);
router.post('/settings/test-razorpay', authorizeRoles('super_admin', 'admin'), verifyRazorpayIntegration);

router.get('/gallery', authorizeRoles('super_admin', 'admin', 'manager'), listAdminGallery);
router.post('/gallery', authorizeRoles('super_admin', 'admin', 'manager'), validate(galleryItemSchema), createGalleryItem);
router.delete('/gallery/:id', authorizeRoles('super_admin', 'admin', 'manager'), deleteGalleryItem);

router.get('/audit-logs', authorizeRoles('super_admin', 'admin'), listAuditLogs);

export default router;
