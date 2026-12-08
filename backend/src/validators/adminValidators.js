import { z } from 'zod';

const localizedText = z.object({
  en: z.string().trim().max(2000).optional().default(''),
  ta: z.string().trim().max(2000).optional().default('')
});

export const roomSchema = z.object({
  roomNumber: z.string().trim().min(1, 'Room number is required.').max(20),
  roomName: z.object({
    en: z.string().trim().min(1, 'Room name (English) is required.').max(120),
    ta: z.string().trim().max(120).optional().default('')
  }),
  floor: z.enum(['ground', 'first']),
  category: z.string().nullable().optional(),
  categoryLabel: localizedText.optional(),
  isAC: z.boolean().default(true),
  maxGuests: z.coerce.number().int().min(1).max(12),
  description: localizedText.optional(),
  facilities: z.array(z.string().trim()).optional(),
  images: z
    .array(
      z.object({
        url: z.string().min(1),
        publicId: z.string().optional().default(''),
        alt: localizedText.optional(),
        isPrimary: z.boolean().optional().default(false)
      })
    )
    .optional(),
  basePrice: z.coerce.number().min(0).default(0),
  pricingConfigured: z.boolean().optional(),
  availabilityStatus: z.enum(['available', 'maintenance', 'inactive']).optional().default('available'),
  displayOrder: z.coerce.number().int().optional().default(0),
  isActive: z.boolean().optional().default(true)
});

export const roomBlockSchema = z.object({
  room: z.string().min(12),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  blockType: z.enum(['maintenance', 'renovation', 'owner_hold']).default('maintenance'),
  reason: z.string().trim().max(300).optional().default('')
});

export const pricingRuleSchema = z.object({
  name: z.string().trim().min(2).max(120),
  ruleType: z.enum([
    'base',
    'daily',
    'weekend',
    'special_date',
    'seasonal',
    'discount',
    'tax',
    'additional_charge'
  ]),
  room: z.string().nullable().optional().default(null),
  roomCategory: z.string().nullable().optional().default(null),
  priority: z.coerce.number().int().min(0).max(1000).default(10),
  startDate: z.string().nullable().optional().default(null),
  endDate: z.string().nullable().optional().default(null),
  daysOfWeek: z.array(z.coerce.number().int().min(0).max(6)).optional().default([]),
  adjustmentType: z.enum(['fixed_rate', 'percentage_markup', 'percentage_discount', 'flat_amount']),
  value: z.coerce.number().min(0),
  isActive: z.boolean().optional().default(true)
});

export const rescheduleSchema = z.object({
  checkIn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  checkOut: z.string().regex(/^\d{4}-\d{2}-\d{2}$/)
});

export const adminCancelBookingSchema = z.object({
  reason: z.string().trim().min(2, 'Cancellation reason is required.').max(300)
});

export const galleryItemSchema = z.object({
  title: localizedText.optional(),
  altText: localizedText.optional(),
  category: z.enum(['exterior', 'rooms', 'facilities', 'surroundings']).default('exterior'),
  imageUrl: z.string().min(1, 'Image URL is required.'),
  publicId: z.string().optional().default(''),
  displayOrder: z.coerce.number().int().optional().default(0),
  isActive: z.boolean().optional().default(true)
});
