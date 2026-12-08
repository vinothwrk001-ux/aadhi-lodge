import { PricingRule, Room, RoomBlock, RoomCategory, RoomNightLock } from '../models/index.js';
import { ApiError, asyncHandler } from '../utils/ApiError.js';
import { parseISODateOnly } from '../utils/dateUtils.js';
import { recordAuditLog } from '../services/auditService.js';
import { deleteCloudinaryImage, uploadImageBuffer } from '../integrations/cloudinary/cloudinaryService.js';

export const listAdminRooms = asyncHandler(async (req, res) => {
  const [rooms, categories, activeBlocks] = await Promise.all([
    Room.find({ propertyId: req.propertyId })
      .populate('category', 'name slug')
      .sort({ displayOrder: 1, roomNumber: 1 })
      .lean(),
    RoomCategory.find({ propertyId: req.propertyId }).lean(),
    RoomBlock.find({ propertyId: req.propertyId, isActive: true, endDate: { $gte: new Date() } })
      .populate('room', 'roomNumber roomName')
      .sort({ startDate: 1 })
      .lean()
  ]);

  res.json({
    success: true,
    data: { rooms, categories, activeBlocks }
  });
});

export const createRoom = asyncHandler(async (req, res) => {
  const payload = { ...req.body, propertyId: req.propertyId };
  if (payload.pricingConfigured === undefined) {
    payload.pricingConfigured = Number(payload.basePrice || 0) > 0;
  }

  const room = await Room.create(payload);

  await recordAuditLog({
    propertyId: req.propertyId,
    actor: req.user._id,
    actorRole: req.user.role,
    action: 'ROOM_CREATED',
    entityType: 'Room',
    entityId: room._id,
    afterState: room.toObject()
  });

  res.status(201).json({ success: true, data: { room } });
});

export const updateRoom = asyncHandler(async (req, res) => {
  const existing = await Room.findOne({ _id: req.params.id, propertyId: req.propertyId });
  if (!existing) {
    throw new ApiError(404, 'Room not found.', 'ROOM_NOT_FOUND');
  }

  const beforeState = existing.toObject();
  const payload = { ...req.body };
  if (payload.basePrice !== undefined && payload.pricingConfigured === undefined) {
    payload.pricingConfigured = Number(payload.basePrice) > 0;
  }

  Object.assign(existing, payload);
  await existing.save();

  await recordAuditLog({
    propertyId: req.propertyId,
    actor: req.user._id,
    actorRole: req.user.role,
    action: 'ROOM_UPDATED',
    entityType: 'Room',
    entityId: existing._id,
    beforeState: {
      roomNumber: beforeState.roomNumber,
      basePrice: beforeState.basePrice,
      availabilityStatus: beforeState.availabilityStatus
    },
    afterState: {
      roomNumber: existing.roomNumber,
      basePrice: existing.basePrice,
      availabilityStatus: existing.availabilityStatus
    }
  });

  res.json({ success: true, data: { room: existing } });
});

export const deleteOrDeactivateRoom = asyncHandler(async (req, res) => {
  const room = await Room.findOne({ _id: req.params.id, propertyId: req.propertyId });
  if (!room) {
    throw new ApiError(404, 'Room not found.', 'ROOM_NOT_FOUND');
  }

  const hasFutureLocks = await RoomNightLock.exists({
    room: room._id,
    status: 'confirmed'
  });

  if (hasFutureLocks && req.query.hard === 'true') {
    throw new ApiError(
      409,
      'Cannot permanently delete a room with existing reservation history. Deactivate it instead.',
      'ROOM_HAS_RESERVATIONS'
    );
  }

  if (req.query.hard === 'true') {
    await room.deleteOne();
  } else {
    room.isActive = false;
    room.availabilityStatus = 'inactive';
    await room.save();
  }

  await recordAuditLog({
    propertyId: req.propertyId,
    actor: req.user._id,
    actorRole: req.user.role,
    action: req.query.hard === 'true' ? 'ROOM_DELETED' : 'ROOM_DEACTIVATED',
    entityType: 'Room',
    entityId: room._id
  });

  res.json({ success: true, message: 'Room updated.' });
});

export const uploadRoomImages = asyncHandler(async (req, res) => {
  const room = await Room.findOne({ _id: req.params.id, propertyId: req.propertyId });
  if (!room) {
    throw new ApiError(404, 'Room not found.', 'ROOM_NOT_FOUND');
  }
  if (!req.files || req.files.length === 0) {
    throw new ApiError(400, 'Please select at least one image file.', 'NO_FILES');
  }

  const uploaded = [];
  for (const file of req.files) {
    const result = await uploadImageBuffer(file.buffer, `aadhi-aanandha-palace/rooms/${room.roomNumber}`);
    const imageDoc = {
      url: result.url,
      publicId: result.publicId,
      alt: { en: room.roomName?.en || room.roomNumber, ta: room.roomName?.ta || '' },
      isPrimary: room.images.length === 0 && uploaded.length === 0
    };
    room.images.push(imageDoc);
    uploaded.push(imageDoc);
  }
  await room.save();

  res.json({ success: true, data: { room, uploaded } });
});

export const removeRoomImage = asyncHandler(async (req, res) => {
  const room = await Room.findOne({ _id: req.params.id, propertyId: req.propertyId });
  if (!room) {
    throw new ApiError(404, 'Room not found.', 'ROOM_NOT_FOUND');
  }

  const img = room.images.id(req.params.imageId);
  if (!img) {
    throw new ApiError(404, 'Image not found.', 'IMAGE_NOT_FOUND');
  }

  if (img.publicId) {
    await deleteCloudinaryImage(img.publicId).catch(() => {});
  }
  img.deleteOne();
  await room.save();

  res.json({ success: true, data: { room } });
});

export const createRoomBlock = asyncHandler(async (req, res) => {
  const { room, startDate, endDate, blockType, reason } = req.body;
  const start = parseISODateOnly(startDate);
  const end = parseISODateOnly(endDate);
  if (!start || !end || end <= start) {
    throw new ApiError(400, 'Invalid maintenance block date range.', 'INVALID_DATE_RANGE');
  }

  const block = await RoomBlock.create({
    propertyId: req.propertyId,
    room,
    startDate: start,
    endDate: end,
    blockType,
    reason,
    createdBy: req.user._id
  });

  await recordAuditLog({
    propertyId: req.propertyId,
    actor: req.user._id,
    actorRole: req.user.role,
    action: 'ROOM_BLOCK_CREATED',
    entityType: 'RoomBlock',
    entityId: block._id,
    afterState: block.toObject()
  });

  res.status(201).json({ success: true, data: { block } });
});

export const removeRoomBlock = asyncHandler(async (req, res) => {
  const block = await RoomBlock.findOneAndUpdate(
    { _id: req.params.blockId, propertyId: req.propertyId },
    { $set: { isActive: false } },
    { new: true }
  );
  if (!block) {
    throw new ApiError(404, 'Room block not found.', 'BLOCK_NOT_FOUND');
  }
  res.json({ success: true, data: { block } });
});

export const listPricingRules = asyncHandler(async (req, res) => {
  const rules = await PricingRule.find({ propertyId: req.propertyId })
    .populate('room', 'roomNumber roomName')
    .populate('roomCategory', 'name')
    .sort({ priority: -1, createdAt: -1 })
    .lean();

  res.json({ success: true, data: { rules } });
});

export const createPricingRule = asyncHandler(async (req, res) => {
  const payload = {
    ...req.body,
    propertyId: req.propertyId,
    startDate: req.body.startDate ? parseISODateOnly(req.body.startDate) : null,
    endDate: req.body.endDate ? parseISODateOnly(req.body.endDate) : null
  };
  const rule = await PricingRule.create(payload);

  await recordAuditLog({
    propertyId: req.propertyId,
    actor: req.user._id,
    actorRole: req.user.role,
    action: 'PRICING_RULE_CREATED',
    entityType: 'PricingRule',
    entityId: rule._id,
    afterState: rule.toObject()
  });

  res.status(201).json({ success: true, data: { rule } });
});

export const updatePricingRule = asyncHandler(async (req, res) => {
  const payload = {
    ...req.body,
    startDate: req.body.startDate ? parseISODateOnly(req.body.startDate) : null,
    endDate: req.body.endDate ? parseISODateOnly(req.body.endDate) : null
  };
  const rule = await PricingRule.findOneAndUpdate(
    { _id: req.params.id, propertyId: req.propertyId },
    { $set: payload },
    { new: true }
  );
  if (!rule) {
    throw new ApiError(404, 'Pricing rule not found.', 'RULE_NOT_FOUND');
  }
  res.json({ success: true, data: { rule } });
});

export const deletePricingRule = asyncHandler(async (req, res) => {
  const rule = await PricingRule.findOneAndDelete({
    _id: req.params.id,
    propertyId: req.propertyId
  });
  if (!rule) {
    throw new ApiError(404, 'Pricing rule not found.', 'RULE_NOT_FOUND');
  }
  res.json({ success: true, message: 'Pricing rule deleted.' });
});
