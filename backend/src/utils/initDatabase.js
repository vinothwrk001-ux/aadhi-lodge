import bcrypt from 'bcryptjs';
import { fileURLToPath } from 'url';
import env from '../config/env.js';
import { connectDatabase, disconnectDatabase } from '../config/database.js';
import { Booking, Gallery, Property, Room, User, WebsiteSettings } from '../models/index.js';
import { DEFAULT_PROPERTY_SLUG } from '../services/propertyService.js';
import { releaseExpiredHolds } from '../services/availabilityService.js';

/**
 * Ensures the core single-property structure (Aadhi Aanandha Palace, 9 room slots across
 * Ground & First floors, initial gallery imagery, and WebsiteSettings) exists in MongoDB.
 * Does NOT invent room categories or pricing; rooms start with configurable rates pending client input.
 */
export const ensureCorePropertyStructure = async () => {
  let property = await Property.findOne({ slug: DEFAULT_PROPERTY_SLUG });
  if (!property) {
    property = await Property.create({
      name: 'Aadhi Aanandha Palace',
      slug: DEFAULT_PROPERTY_SLUG,
      totalRooms: 9,
      floors: ['ground', 'first'],
      location: {
        locality: 'Alandurai',
        city: 'Coimbatore',
        state: 'Tamil Nadu',
        country: 'India'
      }
    });
  }

  const existingSettings = await WebsiteSettings.findOne({ propertyId: property._id });
  if (!existingSettings) {
    await WebsiteSettings.create({ propertyId: property._id });
  }

  const existingRoomCount = await Room.countDocuments({ propertyId: property._id });
  if (existingRoomCount === 0) {
    // 9 rooms across Ground Floor (101-105) and First Floor (201-204)
    const defaultRooms = [
      { roomNumber: '101', floor: 'ground', order: 1 },
      { roomNumber: '102', floor: 'ground', order: 2 },
      { roomNumber: '103', floor: 'ground', order: 3 },
      { roomNumber: '104', floor: 'ground', order: 4 },
      { roomNumber: '105', floor: 'ground', order: 5 },
      { roomNumber: '201', floor: 'first', order: 6 },
      { roomNumber: '202', floor: 'first', order: 7 },
      { roomNumber: '203', floor: 'first', order: 8 },
      { roomNumber: '204', floor: 'first', order: 9 }
    ];

    await Room.insertMany(
      defaultRooms.map((item) => ({
        propertyId: property._id,
        roomNumber: item.roomNumber,
        roomName: {
          en: `Room ${item.roomNumber}`,
          ta: `அறை ${item.roomNumber}`
        },
        floor: item.floor,
        categoryLabel: {
          en: 'Category configurable by management',
          ta: 'வகை நிர்வாகத்தால் அமைக்கப்படும்'
        },
        isAC: true,
        maxGuests: 2,
        description: {
          en: `Air-conditioned room on the ${
            item.floor === 'ground' ? 'Ground Floor' : 'First Floor'
          } with Wi-Fi and parking access at Aadhi Aanandha Palace, Alandurai.`,
          ta: `ஆலந்துறை ஆதி ஆனந்தா பேலஸில் ${
            item.floor === 'ground' ? 'தரை தளத்தில்' : 'முதல் தளத்தில்'
          } முழு ஏசி, வைஃபை மற்றும் வாகன நிறுத்துமிட வசதியுடன் கூடிய அறை.`
        },
        facilities: ['Full AC', 'Wi-Fi', 'Parking'],
        images: [
          {
            url: '/images/room-interior.jpg',
            alt: { en: `Aadhi Aanandha Palace Room ${item.roomNumber}`, ta: `அறை ${item.roomNumber}` },
            isPrimary: true
          }
        ],
        basePrice: 0,
        pricingConfigured: false,
        availabilityStatus: 'available',
        displayOrder: item.order,
        isActive: true
      }))
    );
  }

  const galleryCount = await Gallery.countDocuments({ propertyId: property._id });
  if (galleryCount === 0) {
    await Gallery.insertMany([
      {
        propertyId: property._id,
        title: { en: 'Aadhi Aanandha Palace Exterior', ta: 'ஆதி ஆனந்தா பேலஸ் வெளிப்புறம்' },
        altText: { en: 'Aadhi Aanandha Palace building in Alandurai, Coimbatore', ta: 'ஆதி ஆனந்தா பேலஸ்' },
        category: 'exterior',
        imageUrl: '/images/hero-palace.jpg',
        displayOrder: 1
      },
      {
        propertyId: property._id,
        title: { en: 'Air-Conditioned Guest Suite', ta: 'குளிரூட்டப்பட்ட விருந்தினர் அறை' },
        altText: { en: 'Full AC guest room interior', ta: 'முழு ஏசி அறை உள்புறம்' },
        category: 'rooms',
        imageUrl: '/images/room-interior.jpg',
        displayOrder: 2
      },
      {
        propertyId: property._id,
        title: { en: 'Portico & Dedicated Parking Courtyard', ta: 'வாகன நிறுத்துமிடம் மற்றும் முகப்பு' },
        altText: { en: 'Private lodge parking courtyard', ta: 'வாகன நிறுத்துமிடம்' },
        category: 'facilities',
        imageUrl: '/images/about-courtyard.jpg',
        displayOrder: 3
      },
      {
        propertyId: property._id,
        title: { en: 'Reception & Guest Lounge', ta: 'வரவேற்பு மற்றும் விருந்தினர் பகுதி' },
        altText: { en: 'Lodge reception desk', ta: 'வரவேற்பறை' },
        category: 'facilities',
        imageUrl: '/images/lobby-detail.jpg',
        displayOrder: 4
      }
    ]);
  }

  await Booking.syncIndexes();
  await releaseExpiredHolds(property._id);
  await Booking.updateMany(
    { propertyId: property._id, bookingStatus: { $in: ['expired', 'cancelled'] } },
    { $unset: { idempotencyKey: '' } }
  );

  return property;
};

/**
 * CLI initialization entry point: creates property, 9 room slots, and an initial
 * super_admin user ONLY from environment variables (INIT_ADMIN_EMAIL / INIT_ADMIN_PASSWORD).
 */
const runCliInit = async () => {
  await connectDatabase(env.MONGODB_URI);
  const property = await ensureCorePropertyStructure();

  const adminEmail = process.env.INIT_ADMIN_EMAIL;
  const adminUsername = (process.env.INIT_ADMIN_USERNAME || '').trim().toLowerCase();
  const adminPassword = process.env.INIT_ADMIN_PASSWORD;
  const adminName = process.env.INIT_ADMIN_NAME || 'Property Administrator';
  const adminPhone = process.env.INIT_ADMIN_PHONE || '';

  if ((adminEmail || adminUsername) && adminPassword) {
    const resolvedEmail = (
      adminEmail || `${adminUsername}@aadhiaanandhapalace.local`
    ).toLowerCase();
    const lookupOr = [{ email: resolvedEmail }];
    if (adminUsername) lookupOr.push({ username: adminUsername });

    const existing = await User.findOne({ $or: lookupOr });
    const passwordHash = await bcrypt.hash(adminPassword, 12);

    if (!existing) {
      await User.create({
        propertyId: property._id,
        name: adminName,
        ...(adminUsername ? { username: adminUsername } : {}),
        email: resolvedEmail,
        phone: adminPhone,
        passwordHash,
        role: 'super_admin',
        isActive: true
      });
      console.log(
        `[init:db] Created initial super_admin account (${adminUsername || resolvedEmail})`
      );
    } else {
      if (adminUsername && !existing.username) {
        existing.username = adminUsername;
      }
      existing.passwordHash = passwordHash;
      await existing.save();
      console.log(
        `[init:db] Updated admin credentials for (${adminUsername || resolvedEmail})`
      );
    }
  } else {
    console.log(
      '[init:db] Skipped admin creation (set INIT_ADMIN_EMAIL / INIT_ADMIN_USERNAME and INIT_ADMIN_PASSWORD in backend/.env to create an admin).'
    );
  }

  await disconnectDatabase();
  console.log('[init:db] Database initialization complete.');
};

const isDirectExecution = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (isDirectExecution) {
  runCliInit().catch((err) => {
    console.error('[init:db] Failed:', err);
    process.exit(1);
  });
}
