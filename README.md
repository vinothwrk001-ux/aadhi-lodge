# Aadhi Aanandha Palace — Lodge Booking & Management Platform

**Location:** Alandurai, Coimbatore, Tamil Nadu, India  
**Engineered by:** CODEVAP TECHNOLOGIES

Production MERN (pure JavaScript/JSX) hospitality booking and lodge management platform for Aadhi Aanandha Palace (9 air-conditioned rooms across Ground and First floors, Parking, and Wi-Fi).

## Features

- **Public Hospitality Website**: Bilingual (`English` / `தமிழ்`), iOS-inspired Warm Ivory & Champagne Gold design, GSAP + Lenis + Motion animations, real-time availability search, 9-room showcase, gallery lightbox, Google Maps location, and guest booking lookup/cancellation.
- **Concurrency-Safe Booking Engine**: Atomic per-room, per-night `RoomNightLock` enforcement preventing double bookings, configurable temporary payment holds, maintenance blocks, and priority-based pricing rules.
- **Online Payments (Razorpay)**: Server-side order creation, HMAC-SHA256 signature verification, and idempotent webhook processing (UPI, Cards, Net Banking).
- **Meta WhatsApp Cloud API Automation**: Non-blocking queued template notifications with delivery status webhooks and exponential retry worker.
- **iOS-Inspired Admin Dashboard (`/admin`)**: Real MongoDB aggregation analytics, 9-room CRUD & Cloudinary photo upload, booking lifecycle & walk-in console, customer directory, Excel (`.xlsx`) & PDF (`.pdf`) report exports, CMS settings, and audit logs.

## Documentation

- [Architecture](docs/architecture.md)
- [API Documentation](docs/api-documentation.md)
- [Database Schema](docs/database-schema.md)
- [Deployment Guide](docs/deployment.md)

## Quick Commands

- `npm --prefix backend test` — Run backend Vitest & concurrency integration suite
- `npm --prefix frontend test` — Run frontend Vitest component tests
- `npm --prefix frontend run build` — Build production frontend bundle
- `npm --prefix backend run init:db` — Initialize property, 9 rooms, gallery, and optional `INIT_ADMIN_*` account
