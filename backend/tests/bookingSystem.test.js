import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import env from '../src/config/env.js';
import { connectDatabase, disconnectDatabase } from '../src/config/database.js';
import {
  Booking,
  CancellationRecord,
  Notification,
  Payment,
  PricingRule,
  Room,
  RoomBlock,
  RoomNightLock,
  User
} from '../src/models/index.js';
import { ensureCorePropertyStructure } from '../src/utils/initDatabase.js';
import { releaseExpiredHolds } from '../src/services/availabilityService.js';
import app from '../src/app.js';

let mongod;
let property;
let room101;
let room102;
let adminToken;

const futureDate = (daysAhead) => {
  const d = new Date(Date.now() + daysAhead * 86400_000);
  return d.toISOString().slice(0, 10);
};

beforeAll(async () => {
  env.NODE_ENV = 'test';
  env.RAZORPAY_KEY_ID = 'rzp_test_mock_key';
  env.RAZORPAY_KEY_SECRET = 'rzp_test_mock_secret_123456';
  env.RAZORPAY_WEBHOOK_SECRET = 'rzp_webhook_secret_123456';

  mongod = await MongoMemoryServer.create();
  await connectDatabase(mongod.getUri());
  property = await ensureCorePropertyStructure();

  // Configure pricing on rooms for booking tests
  await Room.updateMany(
    { propertyId: property._id },
    { $set: { basePrice: 2500, pricingConfigured: true } }
  );

  const rooms = await Room.find({ propertyId: property._id }).sort({ roomNumber: 1 });
  room101 = rooms[0];
  room102 = rooms[1];

  const passwordHash = await bcrypt.hash('PalaceAdmin#2026', 10);
  await User.create({
    propertyId: property._id,
    name: 'Test Admin',
    username: 'Lodge',
    email: 'admin@aadhiaanandhapalace.test',
    passwordHash,
    role: 'super_admin'
  });

  const loginRes = await request(app).post('/api/v1/auth/login').send({
    identifier: 'Lodge',
    password: 'PalaceAdmin#2026'
  });
  adminToken = loginRes.body.data.accessToken;
});

beforeEach(async () => {
  await Promise.all([
    Booking.deleteMany({}),
    RoomNightLock.deleteMany({}),
    Payment.deleteMany({}),
    Notification.deleteMany({}),
    RoomBlock.deleteMany({}),
    PricingRule.deleteMany({}),
    CancellationRecord.deleteMany({})
  ]);
  await Room.updateMany(
    { propertyId: property._id },
    { $set: { basePrice: 2500, pricingConfigured: true, availabilityStatus: 'available' } }
  );
});

afterAll(async () => {
  await disconnectDatabase();
  if (mongod) await mongod.stop();
});

describe('Aadhi Aanandha Palace — Core Booking, Concurrency, Payment & Admin Tests', () => {
  it('rejects invalid date ranges (past check-in and check-out <= check-in)', async () => {
    const pastRes = await request(app).get('/api/v1/availability').query({
      checkIn: '2020-01-01',
      checkOut: '2020-01-03'
    });
    expect(pastRes.status).toBe(400);

    const sameDay = futureDate(5);
    const sameRes = await request(app).get('/api/v1/availability').query({
      checkIn: sameDay,
      checkOut: sameDay
    });
    expect(sameRes.status).toBe(400);
  });

  it('prevents double-booking when two customers concurrently book the same room for overlapping dates', async () => {
    const checkIn = futureDate(10);
    const checkOut = futureDate(12);

    const payloadA = {
      roomIds: [String(room101._id)],
      checkIn,
      checkOut,
      guestCount: 2,
      guest: { fullName: 'Customer Alpha', phone: '9876543210', email: 'a@example.com' },
      idPolicyAccepted: true,
      whatsappOptIn: true
    };
    const payloadB = {
      roomIds: [String(room101._id)],
      checkIn: futureDate(11),
      checkOut: futureDate(13),
      guestCount: 2,
      guest: { fullName: 'Customer Beta', phone: '9876500001', email: 'b@example.com' },
      idPolicyAccepted: true,
      whatsappOptIn: false
    };

    const [resA, resB] = await Promise.all([
      request(app).post('/api/v1/bookings').send(payloadA),
      request(app).post('/api/v1/bookings').send(payloadB)
    ]);

    const statuses = [resA.status, resB.status].sort();
    expect(statuses).toEqual([201, 409]);
  });

  it('verifies payment signature, handles duplicate Razorpay webhooks idempotently, and queues WhatsApp safely even without Meta credentials', async () => {
    const bookingRes = await request(app).post('/api/v1/bookings').send({
      roomIds: [String(room101._id)],
      checkIn: futureDate(15),
      checkOut: futureDate(17),
      guestCount: 2,
      guest: { fullName: 'Karthik Rajan', phone: '9876512345', email: 'karthik@example.com' },
      idPolicyAccepted: true,
      whatsappOptIn: true
    });
    expect(bookingRes.status).toBe(201);
    const booking = bookingRes.body.data.booking;
    expect(booking.totalAmount).toBe(5000);

    // Simulate payment order record
    const orderId = 'order_test_001';
    await Payment.create({
      propertyId: property._id,
      paymentReference: 'PAY-TEST-001',
      booking: booking._id,
      gateway: 'razorpay',
      gatewayOrderId: orderId,
      amount: booking.totalAmount,
      currency: 'INR',
      paymentStatus: 'created'
    });

    // Scenario: Browser closed before redirect -> webhook arrives twice
    const webhookPayload = JSON.stringify({
      event: 'payment.captured',
      created_at: 1700000000,
      payload: {
        payment: {
          entity: {
            id: 'pay_test_999',
            order_id: orderId,
            method: 'upi'
          }
        }
      }
    });

    const webhookSig = crypto
      .createHmac('sha256', env.RAZORPAY_WEBHOOK_SECRET)
      .update(webhookPayload)
      .digest('hex');

    const wh1 = await request(app)
      .post('/api/v1/webhooks/razorpay')
      .set('Content-Type', 'application/json')
      .set('x-razorpay-signature', webhookSig)
      .set('x-razorpay-event-id', 'evt_unique_1')
      .send(webhookPayload);

    expect(wh1.status).toBe(200);
    expect(wh1.body.received).toBe(true);

    const wh2 = await request(app)
      .post('/api/v1/webhooks/razorpay')
      .set('Content-Type', 'application/json')
      .set('x-razorpay-signature', webhookSig)
      .set('x-razorpay-event-id', 'evt_unique_1')
      .send(webhookPayload);

    expect(wh2.status).toBe(200);
    expect(wh2.body.duplicate).toBe(true);

    const confirmed = await Booking.findById(booking._id).lean();
    expect(confirmed.bookingStatus).toBe('confirmed');
    expect(confirmed.paymentStatus).toBe('paid');

    // Wait briefly for non-blocking notification creation
    await new Promise((r) => setTimeout(r, 150));
    const notifications = await Notification.find({ booking: booking._id }).lean();
    expect(notifications.length).toBe(1);
    expect(notifications[0].deliveryStatus).toBe('awaiting_credentials');
  });

  it('verifies client-side Razorpay signature check rejects tampered signatures', async () => {
    const bookingRes = await request(app).post('/api/v1/bookings').send({
      roomIds: [String(room102._id)],
      checkIn: futureDate(20),
      checkOut: futureDate(21),
      guestCount: 1,
      guest: { fullName: 'Priya S', phone: '9842211122' },
      idPolicyAccepted: true
    });
    const booking = bookingRes.body.data.booking;

    await Payment.create({
      propertyId: property._id,
      paymentReference: 'PAY-TEST-002',
      booking: booking._id,
      gateway: 'razorpay',
      gatewayOrderId: 'order_test_002',
      amount: booking.totalAmount,
      paymentStatus: 'created'
    });

    const badVerify = await request(app).post('/api/v1/payments/verify').send({
      bookingId: String(booking._id),
      razorpay_order_id: 'order_test_002',
      razorpay_payment_id: 'pay_test_002',
      razorpay_signature: 'tampered_invalid_signature_value'
    });
    expect(badVerify.status).toBe(400);

    const validSig = crypto
      .createHmac('sha256', env.RAZORPAY_KEY_SECRET)
      .update('order_test_002|pay_test_002')
      .digest('hex');

    const goodVerify = await request(app).post('/api/v1/payments/verify').send({
      bookingId: String(booking._id),
      razorpay_order_id: 'order_test_002',
      razorpay_payment_id: 'pay_test_002',
      razorpay_signature: validSig
    });
    expect(goodVerify.status).toBe(200);
    expect(goodVerify.body.data.booking.bookingStatus).toBe('confirmed');
  });

  it('allows customer cancellation and immediately releases room availability', async () => {
    const checkIn = futureDate(25);
    const checkOut = futureDate(27);

    const createRes = await request(app).post('/api/v1/bookings').send({
      roomIds: [String(room101._id)],
      checkIn,
      checkOut,
      guestCount: 2,
      guest: { fullName: 'Meera Nair', phone: '9994411223' },
      idPolicyAccepted: true
    });
    const booking = createRes.body.data.booking;

    const availBefore = await request(app)
      .get('/api/v1/availability')
      .query({ checkIn, checkOut });
    expect(
      availBefore.body.data.availableRooms.some((r) => String(r._id) === String(room101._id))
    ).toBe(false);

    const cancelRes = await request(app).post('/api/v1/bookings/cancel').send({
      bookingReference: booking.bookingReference,
      phone: '9994411223',
      reason: 'Change of travel dates'
    });
    expect(cancelRes.status).toBe(200);
    expect(cancelRes.body.data.booking.bookingStatus).toBe('cancelled');

    const availAfter = await request(app)
      .get('/api/v1/availability')
      .query({ checkIn, checkOut });
    expect(
      availAfter.body.data.availableRooms.some((r) => String(r._id) === String(room101._id))
    ).toBe(true);
  });

  it('blocks maintenance rooms from availability and bookings, and releases expired payment holds', async () => {
    const checkIn = futureDate(30);
    const checkOut = futureDate(32);

    // Block room101 for maintenance
    const blockRes = await request(app)
      .post('/api/v1/admin/rooms/blocks')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        room: String(room101._id),
        startDate: checkIn,
        endDate: checkOut,
        blockType: 'maintenance',
        reason: 'AC servicing'
      });
    expect(blockRes.status).toBe(201);

    const bookBlocked = await request(app).post('/api/v1/bookings').send({
      roomIds: [String(room101._id)],
      checkIn,
      checkOut,
      guestCount: 2,
      guest: { fullName: 'Test Guest', phone: '9000011111' },
      idPolicyAccepted: true
    });
    expect(bookBlocked.status).toBe(409);

    // Expired hold test on room102
    const holdRes = await request(app).post('/api/v1/bookings').send({
      roomIds: [String(room102._id)],
      checkIn,
      checkOut,
      guestCount: 2,
      guest: { fullName: 'Hold Guest', phone: '9000022222' },
      idPolicyAccepted: true
    });
    expect(holdRes.status).toBe(201);
    const holdId = holdRes.body.data.booking._id;

    // Force hold expiry in DB
    await Booking.updateOne(
      { _id: holdId },
      { $set: { holdExpiresAt: new Date(Date.now() - 60_000) } }
    );
    const released = await releaseExpiredHolds(property._id);
    expect(released).toBe(1);

    const expiredBooking = await Booking.findById(holdId).lean();
    expect(expiredBooking.bookingStatus).toBe('expired');

    // Re-booking with the same idempotencyKey after expiry must create a fresh active hold
    const retryRes = await request(app).post('/api/v1/bookings').send({
      roomIds: [String(room102._id)],
      checkIn,
      checkOut,
      guestCount: 2,
      guest: { fullName: 'Hold Guest', phone: '9000022222' },
      idPolicyAccepted: true,
      idempotencyKey: 'same_key_after_expiry'
    });
    expect(retryRes.status).toBe(201);
    await Booking.updateOne(
      { _id: retryRes.body.data.booking._id },
      { $set: { holdExpiresAt: new Date(Date.now() - 60_000) } }
    );
    const retryAfterExpiry = await request(app).post('/api/v1/bookings').send({
      roomIds: [String(room102._id)],
      checkIn,
      checkOut,
      guestCount: 2,
      guest: { fullName: 'Hold Guest', phone: '9000022222' },
      idPolicyAccepted: true,
      idempotencyKey: 'same_key_after_expiry'
    });
    expect(retryAfterExpiry.status).toBe(201);
    expect(retryAfterExpiry.body.data.booking.bookingStatus).toBe('pending_payment');
    expect(String(retryAfterExpiry.body.data.booking._id)).not.toBe(
      String(retryRes.body.data.booking._id)
    );
  });

  it('applies admin pricing rules server-side and protects admin endpoints with RBAC', async () => {
    const unauth = await request(app).get('/api/v1/admin/dashboard');
    expect(unauth.status).toBe(401);

    // Create a special date pricing rule on room101
    const checkIn = futureDate(40);
    const checkOut = futureDate(42);

    const ruleRes = await request(app)
      .post('/api/v1/admin/pricing-rules')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Festival Tariff',
        ruleType: 'special_date',
        room: String(room101._id),
        priority: 100,
        startDate: checkIn,
        endDate: checkOut,
        adjustmentType: 'fixed_rate',
        value: 3200
      });
    expect(ruleRes.status).toBe(201);

    const quoteRes = await request(app).post('/api/v1/bookings/quote').send({
      roomIds: [String(room101._id)],
      checkIn,
      checkOut
    });
    expect(quoteRes.status).toBe(200);
    expect(quoteRes.body.data.bookingAmount).toBe(6400);

    const dashRes = await request(app)
      .get('/api/v1/admin/dashboard')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(dashRes.status).toBe(200);
    expect(dashRes.body.data.kpis.totalRooms).toBe(9);
  });

  it('handles concurrent refresh requests within the grace window without revoking the session', async () => {
    const loginRes = await request(app).post('/api/v1/auth/login').send({
      identifier: 'Lodge',
      password: 'PalaceAdmin#2026'
    });
    expect(loginRes.status).toBe(200);
    const cookies = loginRes.headers['set-cookie'];
    const refreshCookie = cookies.find((c) => c.startsWith('aap_refresh_token='));
    expect(refreshCookie).toBeTruthy();

    const firstRefresh = await request(app)
      .post('/api/v1/auth/refresh')
      .set('Cookie', refreshCookie);
    expect(firstRefresh.status).toBe(200);

    // Simulate a racing parallel request using the just-rotated cookie within 15s grace window
    const racingRefresh = await request(app)
      .post('/api/v1/auth/refresh')
      .set('Cookie', refreshCookie);
    expect(racingRefresh.status).toBe(200);
    expect(racingRefresh.body.data.accessToken).toBeTruthy();

    // And the newly issued rotated cookie continues working cleanly
    const nextCookie = firstRefresh.headers['set-cookie'].find((c) =>
      c.startsWith('aap_refresh_token=')
    );
    const followUp = await request(app)
      .post('/api/v1/auth/refresh')
      .set('Cookie', nextCookie);
    expect(followUp.status).toBe(200);
  });
});
