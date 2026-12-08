import { Gallery, Room, RoomCategory } from '../models/index.js';
import { ApiError, asyncHandler } from '../utils/ApiError.js';
import { checkAvailability } from '../services/availabilityService.js';
import { getPropertySettings, resolveProperty } from '../services/propertyService.js';
import { integrationsStatus } from '../config/env.js';

export const getPublicSiteData = asyncHandler(async (req, res) => {
  const slug = req.headers['x-property-slug'] || req.query.property || undefined;
  const property = await resolveProperty(slug);
  const [settings, categories, gallery] = await Promise.all([
    getPropertySettings(property._id),
    RoomCategory.find({ propertyId: property._id, isActive: true }).lean(),
    Gallery.find({ propertyId: property._id, isActive: true })
      .sort({ displayOrder: 1, createdAt: -1 })
      .lean()
  ]);

  res.json({
    success: true,
    data: {
      property,
      settings,
      categories,
      gallery,
      integrations: integrationsStatus()
    }
  });
});

export const getPublicRooms = asyncHandler(async (req, res) => {
  const slug = req.headers['x-property-slug'] || req.query.property || undefined;
  const property = await resolveProperty(slug);

  const rooms = await Room.find({ propertyId: property._id, isActive: true })
    .populate('category', 'name slug')
    .sort({ displayOrder: 1, roomNumber: 1 })
    .lean();

  res.json({
    success: true,
    data: { rooms }
  });
});

export const getPublicRoomById = asyncHandler(async (req, res) => {
  const slug = req.headers['x-property-slug'] || req.query.property || undefined;
  const property = await resolveProperty(slug);

  const room = await Room.findOne({
    _id: req.params.id,
    propertyId: property._id,
    isActive: true
  })
    .populate('category', 'name slug description')
    .lean();

  if (!room) {
    throw new ApiError(404, 'Room not found.', 'ROOM_NOT_FOUND');
  }

  res.json({
    success: true,
    data: { room }
  });
});

export const getAvailability = asyncHandler(async (req, res) => {
  const slug = req.headers['x-property-slug'] || req.query.property || undefined;
  const property = await resolveProperty(slug);
  const { checkIn, checkOut, guests, rooms } = req.query;

  const availability = await checkAvailability({
    propertyId: property._id,
    checkIn,
    checkOut,
    guests,
    roomsRequested: rooms
  });

  res.json({
    success: true,
    data: availability
  });
});
