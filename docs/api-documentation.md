# REST API Documentation (`/api/v1`)

Interactive Swagger UI is served at `/api/v1/docs` when the backend is running.

## Public Endpoints

| Method | Path | Description |
|---|---|---|
| GET | `/api/v1/health` | Health & integration readiness status |
| GET | `/api/v1/public/site` | Property details, `WebsiteSettings`, categories, gallery |
| GET | `/api/v1/rooms` | Active rooms list |
| GET | `/api/v1/rooms/:id` | Single room detail |
| GET | `/api/v1/availability?checkIn=YYYY-MM-DD&checkOut=YYYY-MM-DD&guests=2&rooms=1` | Real-time room availability & stay pricing quotes |
| POST | `/api/v1/bookings/quote` | Server-authoritative pricing breakdown |
| POST | `/api/v1/bookings` | Create booking hold (concurrency-safe) |
| GET | `/api/v1/bookings/lookup?bookingReference=...&phone=...` | Guest reservation lookup |
| POST | `/api/v1/bookings/cancel` | Eligible customer cancellation |
| POST | `/api/v1/payments/create-order` | Create Razorpay order for booking hold |
| POST | `/api/v1/payments/verify` | Verify Razorpay HMAC signature & confirm booking |

## Webhooks

| Method | Path | Description |
|---|---|---|
| POST | `/api/v1/webhooks/razorpay` | Raw-body HMAC verified payment & refund webhook |
| GET | `/api/v1/webhooks/whatsapp` | Meta Cloud API `hub.verify_token` verification |
| POST | `/api/v1/webhooks/whatsapp` | Meta delivery status updates (`sent`, `delivered`, `read`, `failed`) |

## Authentication & Admin Endpoints (Bearer JWT / HTTP-only Cookie)

- `POST /api/v1/auth/login`, `POST /api/v1/auth/refresh`, `POST /api/v1/auth/logout`, `POST /api/v1/auth/forgot-password`, `POST /api/v1/auth/reset-password`, `GET /api/v1/auth/me`
- `GET /api/v1/admin/dashboard` — MongoDB aggregation KPIs & chart series
- `GET/POST/PATCH/DELETE /api/v1/admin/rooms` + `POST /api/v1/admin/rooms/:id/images` + `POST/DELETE /api/v1/admin/rooms/blocks`
- `GET/POST/PATCH/DELETE /api/v1/admin/pricing-rules`
- `GET/POST /api/v1/admin/bookings`, `GET /api/v1/admin/bookings/:id`, `PATCH /api/v1/admin/bookings/:id/status`, `POST /api/v1/admin/bookings/:id/cancel`, `POST /api/v1/admin/bookings/:id/reschedule`
- `GET /api/v1/admin/customers`, `GET /api/v1/admin/customers/:id`
- `GET /api/v1/admin/whatsapp/logs`, `POST /api/v1/admin/whatsapp/send`
- `GET /api/v1/admin/reports?type=bookings|revenue|occupancy|cancellations|payments&format=json|xlsx|pdf`
- `GET/PATCH /api/v1/admin/settings`, `POST /api/v1/admin/settings/upload`, `GET/POST/DELETE /api/v1/admin/gallery`, `GET /api/v1/admin/audit-logs`
