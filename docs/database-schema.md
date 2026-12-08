# Database Schema Overview

All collections live in MongoDB via Mongoose (`backend/src/models/`) and carry `propertyId` (`ObjectId -> Property`) for multi-property readiness.

1. **Property**: Property metadata (`name`, `slug`, `totalRooms: 9`, `floors: ['ground', 'first']`, `timezone: 'Asia/Kolkata'`).
2. **User**: Admin/Manager/Staff credentials (`passwordHash` via bcrypt, `role`, `refreshTokens`, `failedLoginAttempts`, `lockUntil`, `resetPasswordTokenHash`).
3. **RoomCategory**: Bilingual category templates (`name.en`, `name.ta`, `defaultCapacity`, `basePrice`).
4. **Room**: Individual room records across Ground Floor (`101–105`) and First Floor (`201–204`) with `isAC`, `maxGuests`, `facilities`, `images`, `basePrice`, `pricingConfigured`, `availabilityStatus`.
5. **Customer**: Guest profiles indexed uniquely on `{ propertyId, phone }`.
6. **Booking**: Normalized reservations with `bookingReference` (unique), `rooms[]`, UTC `checkInDate` / `checkOutDate`, pricing breakdown, `paymentStatus`, `bookingStatus`, `holdExpiresAt`, `idempotencyKey`.
7. **RoomNightLock**: Atomic per-room, per-night lock `{ room, nightDate }` with unique index preventing concurrent double bookings.
8. **Payment**: Gateway order/payment tracking, `webhookVerified`, and `processedWebhookEventIds` for idempotent webhook handling.
9. **PricingRule**: Priority-ordered rate, weekend, special-date, seasonal, discount, tax, and additional charge rules.
10. **RoomBlock**: Maintenance, renovation, or owner hold date ranges.
11. **Notification**: WhatsApp Cloud API template payloads, `providerMessageId`, `deliveryStatus`, `retryCount`, and `nextRetryAt`.
12. **Gallery**: Bilingual categorized property photography.
13. **WebsiteSettings**: Editable hero, about, contact, Google Maps URLs, policies (`en`/`ta`), and booking hold/tax configuration.
14. **CancellationRecord**: Cancellation reason, fee, and refund status audit trail.
15. **AuditLog**: Immutable trail of administrative and booking state transitions.
