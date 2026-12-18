import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import fs from 'node:fs/promises';
import path from 'node:path';
import app from '../app.js';
import { User } from '../models/User.js';
import { Restaurant } from '../models/Restaurant.js';
import { Booking } from '../models/Booking.js';
import { SlotLedger } from '../models/SlotLedger.js';

let mongod: MongoMemoryServer;

async function registerAndToken(payload: {
  name: string;
  email: string;
  password: string;
  role?: 'user' | 'owner';
}) {
  const res = await request(app).post('/api/auth/register').send(payload);
  expect(res.status).toBe(201);
  return {
    token: res.body.data.token as string,
    user: res.body.data.user as Record<string, unknown>,
  };
}

async function createAdminAndToken() {
  const admin = await User.create({
    name: 'Platform Admin',
    email: 'admin@test.quickdine.io',
    password: 'Password123!',
    role: 'admin',
  });
  const loginRes = await request(app)
    .post('/api/auth/login')
    .send({ email: admin.email, password: 'Password123!' });
  expect(loginRes.status).toBe(200);
  return {
    token: loginRes.body.data.token as string,
    user: loginRes.body.data.user as Record<string, unknown>,
  };
}

describe('QuickDine REST API integration suite', () => {
  beforeAll(async () => {
    mongod = await MongoMemoryServer.create();
    await mongoose.connect(mongod.getUri());
  });

  afterAll(async () => {
    await mongoose.disconnect();
    await mongod.stop();
  });

  beforeEach(async () => {
    await Promise.all([
      Booking.deleteMany({}),
      SlotLedger.deleteMany({}),
      Restaurant.deleteMany({}),
      User.deleteMany({}),
    ]);
  });

  it('supports user, owner, and admin roles while hiding password fields in all responses', async () => {
    const diner = await registerAndToken({
      name: 'Alice Diner',
      email: 'alice@test.io',
      password: 'Password123!',
      role: 'user',
    });
    expect(diner.user.role).toBe('user');
    expect(diner.user.password).toBeUndefined();

    const owner = await registerAndToken({
      name: 'Bob Owner',
      email: 'bob@test.io',
      password: 'Password123!',
      role: 'owner',
    });
    expect(owner.user.role).toBe('owner');
    expect(owner.user.password).toBeUndefined();

    const admin = await createAdminAndToken();
    expect(admin.user.role).toBe('admin');
    expect(admin.user.password).toBeUndefined();

    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${diner.token}`);
    expect(meRes.status).toBe(200);
    expect(meRes.body.data.user.password).toBeUndefined();

    const usersListRes = await request(app)
      .get('/api/admin/users')
      .set('Authorization', `Bearer ${admin.token}`);
    expect(usersListRes.status).toBe(200);
    for (const u of usersListRes.body.data.users) {
      expect(u.password).toBeUndefined();
    }

    // RBAC checks
    const userCreateRest = await request(app)
      .post('/api/restaurants')
      .set('Authorization', `Bearer ${diner.token}`)
      .send({
        name: 'Unauthorized Cafe',
        description: 'Should not be allowed for user role.',
        cuisine: 'Cafe',
        city: 'NYC',
        address: '123 Main St',
        seatCapacity: 10,
      });
    expect(userCreateRest.status).toBe(403);

    const ownerAdminCheck = await request(app)
      .get('/api/admin/stats')
      .set('Authorization', `Bearer ${owner.token}`);
    expect(ownerAdminCheck.status).toBe(403);
  });

  it('creates restaurants with unique slugs and blocks bookings until approved by admin', async () => {
    const owner = await registerAndToken({
      name: 'Marco Owner',
      email: 'marco@test.io',
      password: 'Password123!',
      role: 'owner',
    });
    const diner = await registerAndToken({
      name: 'Sophia Diner',
      email: 'sophia@test.io',
      password: 'Password123!',
      role: 'user',
    });
    const admin = await createAdminAndToken();

    const r1 = await request(app)
      .post('/api/restaurants')
      .set('Authorization', `Bearer ${owner.token}`)
      .send({
        name: 'Bistro Nova',
        description: 'Contemporary European dining with seasonal tasting plates.',
        cuisine: 'French',
        city: 'Austin',
        address: '100 Congress Ave',
        seatCapacity: 12,
        timeSlots: ['18:00', '20:00'],
      });
    expect(r1.status).toBe(201);
    expect(r1.body.data.restaurant.slug).toBe('bistro-nova');
    expect(r1.body.data.restaurant.approvalStatus).toBe('pending');

    // Duplicate name generates unique slug
    const r2 = await request(app)
      .post('/api/restaurants')
      .set('Authorization', `Bearer ${owner.token}`)
      .send({
        name: 'Bistro Nova',
        description: 'Second branch of Bistro Nova in downtown Seattle.',
        cuisine: 'French',
        city: 'Seattle',
        address: '200 Pine St',
        seatCapacity: 16,
        timeSlots: ['18:00', '20:00'],
      });
    expect(r2.status).toBe(201);
    expect(r2.body.data.restaurant.slug).toBe('bistro-nova-2');

    // Pending restaurants do not appear in public list
    const publicList = await request(app).get('/api/restaurants');
    expect(publicList.status).toBe(200);
    expect(publicList.body.data.restaurants).toHaveLength(0);

    // Booking on pending restaurant is blocked
    const pendingBookingAttempt = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${diner.token}`)
      .send({
        restaurantId: r1.body.data.restaurant._id,
        date: '2026-12-25',
        timeSlot: '18:00',
        guestCount: 2,
      });
    expect(pendingBookingAttempt.status).toBe(403);
    expect(pendingBookingAttempt.body.code).toBe('RESTAURANT_NOT_APPROVED');

    // Admin rejects r2 and approves r1
    const rejectRes = await request(app)
      .patch(`/api/admin/restaurants/${r2.body.data.restaurant._id}/review`)
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ approvalStatus: 'rejected', rejectionReason: 'Incomplete address.' });
    expect(rejectRes.status).toBe(200);
    expect(rejectRes.body.data.restaurant.approvalStatus).toBe('rejected');

    const rejectedBookingAttempt = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${diner.token}`)
      .send({
        restaurantId: r2.body.data.restaurant._id,
        date: '2026-12-25',
        timeSlot: '18:00',
        guestCount: 2,
      });
    expect(rejectedBookingAttempt.status).toBe(403);

    const approveRes = await request(app)
      .patch(`/api/admin/restaurants/${r1.body.data.restaurant._id}/review`)
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ approvalStatus: 'approved' });
    expect(approveRes.status).toBe(200);
    expect(approveRes.body.data.restaurant.approvalStatus).toBe('approved');
  });

  it('tracks real-time slot availability, prevents concurrent overbooking, and supports cancellations/completions', async () => {
    const owner = await registerAndToken({
      name: 'Kenji Owner',
      email: 'kenji@test.io',
      password: 'Password123!',
      role: 'owner',
    });
    const diner1 = await registerAndToken({
      name: 'Diner One',
      email: 'd1@test.io',
      password: 'Password123!',
    });
    const diner2 = await registerAndToken({
      name: 'Diner Two',
      email: 'd2@test.io',
      password: 'Password123!',
    });
    const admin = await createAdminAndToken();

    const createRest = await request(app)
      .post('/api/restaurants')
      .set('Authorization', `Bearer ${owner.token}`)
      .send({
        name: 'Counter Ten',
        description: 'Intimate 10-seat omakase counter with live availability.',
        cuisine: 'Japanese',
        city: 'San Francisco',
        address: '88 Market St',
        seatCapacity: 10,
        timeSlots: ['19:00', '21:00'],
      });
    const restId = createRest.body.data.restaurant._id as string;

    await request(app)
      .patch(`/api/admin/restaurants/${restId}/review`)
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ approvalStatus: 'approved' });

    const targetDate = '2026-12-30';

    // Concurrent booking race: two requests of 6 seats each on a 10-seat slot
    const [resA, resB] = await Promise.all([
      request(app)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${diner1.token}`)
        .send({
          restaurantId: restId,
          date: targetDate,
          timeSlot: '19:00',
          guestCount: 6,
          occasion: 'birthday',
          specialRequests: 'Window seat please',
        }),
      request(app)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${diner2.token}`)
        .send({
          restaurantId: restId,
          date: targetDate,
          timeSlot: '19:00',
          guestCount: 6,
          occasion: 'anniversary',
        }),
    ]);

    const statuses = [resA.status, resB.status].sort();
    expect(statuses).toEqual([201, 409]);

    const winningRes = resA.status === 201 ? resA : resB;
    const bookingId = winningRes.body.data.booking.bookingId as string;
    const bookingObjectId = winningRes.body.data.booking._id as string;
    expect(bookingId).toMatch(/^QD-20261230-[A-F0-9]{6}$/);
    expect(winningRes.body.data.booking.user.password).toBeUndefined();

    // Check real-time slot availability shows 4 remaining seats
    const availRes = await request(app).get(
      `/api/restaurants/counter-ten/availability?date=${targetDate}&guests=4`
    );
    expect(availRes.status).toBe(200);
    const slot1900 = availRes.body.data.slots.find(
      (s: { timeSlot: string }) => s.timeSlot === '19:00'
    );
    expect(slot1900.bookedSeats).toBe(6);
    expect(slot1900.availableSeats).toBe(4);
    expect(slot1900.isAvailable).toBe(true);

    // Book the remaining 4 seats
    const fillRes = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${diner2.token}`)
      .send({
        restaurantId: restId,
        date: targetDate,
        timeSlot: '19:00',
        guestCount: 4,
      });
    expect(fillRes.status).toBe(201);

    // Now slot has 0 seats; booking 1 more fails with 409
    const overflowRes = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${diner1.token}`)
      .send({
        restaurantId: restId,
        date: targetDate,
        timeSlot: '19:00',
        guestCount: 1,
      });
    expect(overflowRes.status).toBe(409);

    // Customer cannot mark booking completed
    const userCompleteAttempt = await request(app)
      .patch(`/api/bookings/${bookingObjectId}/status`)
      .set('Authorization', `Bearer ${diner1.token}`)
      .send({ status: 'completed' });
    expect(userCompleteAttempt.status).toBe(403);

    // Cancel the 4-seat booking and verify 4 seats reopen
    const cancelRes = await request(app)
      .patch(`/api/bookings/${fillRes.body.data.booking._id}/status`)
      .set('Authorization', `Bearer ${diner2.token}`)
      .send({ status: 'cancelled' });
    expect(cancelRes.status).toBe(200);
    expect(cancelRes.body.data.booking.status).toBe('cancelled');

    const availAfterCancel = await request(app).get(
      `/api/restaurants/counter-ten/availability?date=${targetDate}`
    );
    const slotAfter = availAfterCancel.body.data.slots.find(
      (s: { timeSlot: string }) => s.timeSlot === '19:00'
    );
    expect(slotAfter.availableSeats).toBe(4);

    // Owner marks the winning booking completed
    const completeRes = await request(app)
      .patch(`/api/bookings/${bookingObjectId}/status`)
      .set('Authorization', `Bearer ${owner.token}`)
      .send({ status: 'completed' });
    expect(completeRes.status).toBe(200);
    expect(completeRes.body.data.booking.status).toBe('completed');
  });

  it('handles image upload via Multer (with local fallback when Cloudinary env is unset)', async () => {
    const owner = await registerAndToken({
      name: 'Upload Owner',
      email: 'upload@test.io',
      password: 'Password123!',
      role: 'owner',
    });
    const diner = await registerAndToken({
      name: 'Upload Diner',
      email: 'udiner@test.io',
      password: 'Password123!',
    });

    // Minimal 1x1 PNG binary
    const pngBuffer = Buffer.from(
      '89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000a49444154789c63000100000500010d0a2db40000000049454e44ae426082',
      'hex'
    );

    const dinerAttempt = await request(app)
      .post('/api/uploads/image')
      .set('Authorization', `Bearer ${diner.token}`)
      .attach('image', pngBuffer, { filename: 'test.png', contentType: 'image/png' });
    expect(dinerAttempt.status).toBe(403);

    const uploadRes = await request(app)
      .post('/api/uploads/image')
      .set('Authorization', `Bearer ${owner.token}`)
      .attach('image', pngBuffer, { filename: 'cover.png', contentType: 'image/png' });
    expect(uploadRes.status).toBe(201);
    expect(uploadRes.body.data.url).toMatch(/^\/uploads\/.+\.png$/);

    // Clean up uploaded test file
    const savedFilename = path.basename(uploadRes.body.data.url);
    await fs.rm(path.resolve(process.cwd(), 'uploads', savedFilename), { force: true });
  });
});
