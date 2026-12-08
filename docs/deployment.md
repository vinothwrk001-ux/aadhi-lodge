# Deployment & Production Setup Guide

**Developer:** CODEVAP TECHNOLOGIES  
**Property:** Aadhi Aanandha Palace — Alandurai, Coimbatore, Tamil Nadu, India

## 1. Development Setup

1. Copy environment templates:
   - `cp backend/.env.example backend/.env`
   - `cp frontend/.env.example frontend/.env`
2. Set `MONGODB_URI`, strong `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET` (32+ chars), and initial admin variables (`INIT_ADMIN_NAME`, `INIT_ADMIN_EMAIL`, `INIT_ADMIN_PASSWORD`) in `backend/.env`.
3. Install dependencies:
   - `npm --prefix backend install`
   - `npm --prefix frontend install`
4. Initialize database & admin account:
   - `npm --prefix backend run init:db`
5. Start development servers:
   - Terminal 1: `npm run dev:backend`
   - Terminal 2: `npm run dev:frontend`

## 2. Client Credentials Required Before Going Live

The following integrations are fully implemented and require client-provided credentials in `backend/.env`:
- **Razorpay (Free Test Mode & Live Mode)**:
  - **Free Test Mode (₹0, no KYC required)**: Sign in to Razorpay Dashboard, toggle **Test Mode** on, navigate to **Account & Settings → API Keys → Generate Test Key**, and paste `RAZORPAY_KEY_ID=rzp_test_...` and `RAZORPAY_KEY_SECRET=...` into `backend/.env`. Test checkout with UPI `success@razorpay` or card `4111 1111 1111 1111`.
  - **Live Mode**: Replace with `rzp_live_...` keys and configure webhook URL `https://<domain>/api/v1/webhooks/razorpay` (`RAZORPAY_WEBHOOK_SECRET`) for `payment.captured`, `payment.failed`, `refund.processed`.
- **Meta WhatsApp Cloud API**: `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_BUSINESS_ACCOUNT_ID`, `WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_WEBHOOK_VERIFY_TOKEN`, `META_APP_SECRET` (configure webhook URL: `https://<domain>/api/v1/webhooks/whatsapp`). Meta usage charges are billed directly to the client's Meta Business account.
- **Cloudinary**: `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`.
- **SMTP Email**: `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`.
- **Room Tariffs & Contact Details**: Configure all 9 room categories, nightly rates, phone, email, and logo inside `/admin/rooms` and `/admin/settings`.

## 3. Production Deployment (Ubuntu + Nginx + PM2 + MongoDB Atlas)

1. Build frontend: `npm --prefix frontend run build` (outputs `frontend/dist/`).
2. Run backend via PM2:
   ```bash
   NODE_ENV=production pm2 start backend/src/server.js --name aadhi-palace-api
   pm2 save
   ```
3. Configure Nginx reverse proxy over HTTPS (Let's Encrypt Certbot):
   - Serve `frontend/dist/` for `/` with `try_files $uri /index.html;`
   - Proxy `/api/` to `http://127.0.0.1:5000` forwarding `X-Forwarded-For` and `X-Forwarded-Proto`.
4. Set `COOKIE_SECURE=true`, `NODE_ENV=production`, and `CLIENT_URL=https://<your-domain>` in `backend/.env`.
5. Schedule automated daily `mongodump` backups (or MongoDB Atlas continuous cloud backup) and verify restore drills monthly.
