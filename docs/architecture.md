# System Architecture — Aadhi Aanandha Palace

**Engineered by:** CODEVAP TECHNOLOGIES  
**Stack:** Pure JavaScript MERN (React 18 + Vite + Tailwind CSS + Node.js + Express ESM + MongoDB / Mongoose)

## 1. High-Level Architecture

- **Frontend (`frontend/`)**: Single-page application split into two distinct experiences:
  - **Public Hospitality Website**: Bilingual (`en` / `ta`), iOS-inspired Warm Ivory & Champagne Gold visual system, Lenis smooth scrolling, GSAP ScrollTrigger reveals, Motion micro-interactions, real-time availability search, and 6-step booking + Razorpay checkout.
  - **Admin Dashboard (`/admin`)**: Lazy-loaded code-split management console with collapsible desktop sidebar, mobile bottom tab bar, real MongoDB aggregation analytics, 9-room inventory manager, booking lifecycle controls, pricing rules engine, Excel/PDF reporting, WhatsApp logs, and CMS settings.
- **Backend (`backend/`)**: Modular Express REST API (`/api/v1`) with strict service-layer separation, Zod request validation, JWT access + HTTP-only refresh token rotation, Helmet, CORS, rate limiting, and NoSQL operator sanitization.
- **Database (`MongoDB`)**: Normalized Mongoose schemas scoped by `propertyId` (`Property` slug `aadhi-aanandha-palace`) for SaaS-ready multi-property extensibility.

## 2. Concurrency-Safe Room Allocation

Double booking is prevented at the MongoDB storage engine layer using `RoomNightLock` with a unique compound index `{ room: 1, nightDate: 1 }`:
1. Before availability checks or booking creation, `releaseExpiredHolds()` clears expired `pending_payment` holds (`holdExpiresAt <= now`).
2. `RoomBlock` records are checked for maintenance/renovation overlaps.
3. Creating a booking inserts one `RoomNightLock` per room per night in `[checkIn, checkOut)` (wrapped in a MongoDB transaction on replica sets, with compensating rollback on standalone instances).
4. Duplicate key errors (`11000`) return HTTP `409 ROOM_ALREADY_RESERVED`.

## 3. Payment & WhatsApp Decoupling

- **Payments**: Orders are created server-side via Razorpay Orders API. Both frontend verification (`/payments/verify`) and async webhooks (`/webhooks/razorpay`) verify HMAC-SHA256 signatures and guard against duplicate webhooks via `processedWebhookEventIds`.
- **WhatsApp Automation**: `queueBookingWhatsAppNotification()` persists a `Notification` document in MongoDB and dispatches via Meta WhatsApp Cloud API asynchronously. WhatsApp outages or unconfigured credentials never block confirmed bookings.
