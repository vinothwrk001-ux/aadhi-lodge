import { AuditLog, Gallery, WebsiteSettings } from '../models/index.js';
import { ApiError, asyncHandler } from '../utils/ApiError.js';
import { integrationsStatus } from '../config/env.js';
import { recordAuditLog } from '../services/auditService.js';
import { deleteCloudinaryImage, uploadImageBuffer } from '../integrations/cloudinary/cloudinaryService.js';
import { testRazorpayConnectivity } from '../integrations/payments/razorpayService.js';

export const getAdminSettings = asyncHandler(async (req, res) => {
  let settings = await WebsiteSettings.findOne({ propertyId: req.propertyId }).lean();
  if (!settings) {
    settings = (await WebsiteSettings.create({ propertyId: req.propertyId })).toObject();
  }

  res.json({
    success: true,
    data: {
      settings,
      integrations: integrationsStatus()
    }
  });
});

export const updateAdminSettings = asyncHandler(async (req, res) => {
  const settings = await WebsiteSettings.findOneAndUpdate(
    { propertyId: req.propertyId },
    { $set: req.body },
    { upsert: true, new: true }
  );

  await recordAuditLog({
    propertyId: req.propertyId,
    actor: req.user._id,
    actorRole: req.user.role,
    action: 'SETTINGS_UPDATED',
    entityType: 'WebsiteSettings',
    entityId: settings._id
  });

  res.json({ success: true, data: { settings } });
});

export const uploadSiteAsset = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new ApiError(400, 'Please upload an image file.', 'NO_FILE');
  }

  const uploaded = await uploadImageBuffer(req.file.buffer, 'aadhi-aanandha-palace/site');
  res.json({ success: true, data: uploaded });
});

export const listAdminGallery = asyncHandler(async (req, res) => {
  const items = await Gallery.find({ propertyId: req.propertyId })
    .sort({ displayOrder: 1, createdAt: -1 })
    .lean();
  res.json({ success: true, data: { items } });
});

export const createGalleryItem = asyncHandler(async (req, res) => {
  const item = await Gallery.create({
    ...req.body,
    propertyId: req.propertyId
  });
  res.status(201).json({ success: true, data: { item } });
});

export const deleteGalleryItem = asyncHandler(async (req, res) => {
  const item = await Gallery.findOneAndDelete({
    _id: req.params.id,
    propertyId: req.propertyId
  });
  if (!item) {
    throw new ApiError(404, 'Gallery item not found.', 'GALLERY_ITEM_NOT_FOUND');
  }
  if (item.publicId) {
    await deleteCloudinaryImage(item.publicId).catch(() => {});
  }
  res.json({ success: true, message: 'Gallery item removed.' });
});

export const listAuditLogs = asyncHandler(async (req, res) => {
  const logs = await AuditLog.find({ propertyId: req.propertyId })
    .populate('actor', 'name email role')
    .sort({ createdAt: -1 })
    .limit(100)
    .lean();
  res.json({ success: true, data: { logs } });
});

export const verifyRazorpayIntegration = asyncHandler(async (_req, res) => {
  const status = await testRazorpayConnectivity();
  res.json({ success: true, data: status });
});
