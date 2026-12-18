import type { Request, Response } from 'express';
import { z } from 'zod';
import { BOOKING_OCCASIONS, BOOKING_STATUSES, type BookingStatus } from '../models/Booking.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { AppError } from '../utils/AppError.js';
import { getParam } from '../utils/http.js';
import * as bookingService from '../services/bookingService.js';

export const createBookingSchema = z.object({
  restaurantId: z.string().trim().min(1, 'Restaurant ID or slug is required'),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD'),
  timeSlot: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Time slot must be HH:mm'),
  guestCount: z.coerce.number().int().min(1, 'At least 1 guest is required').max(100),
  occasion: z.enum(BOOKING_OCCASIONS).optional().default('none'),
  specialRequests: z.string().trim().max(500).optional().default(''),
});

export const updateBookingStatusSchema = z.object({
  status: z.enum(['cancelled', 'completed']),
});

export const create = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw new AppError('Authentication required.', 401);
  const booking = await bookingService.createBooking(req.user.id, req.body);
  res.status(201).json({
    success: true,
    data: { booking },
  });
});

export const listMine = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw new AppError('Authentication required.', 401);
  const statusParam = req.query.status as string | undefined;
  const status = BOOKING_STATUSES.includes(statusParam as BookingStatus)
    ? (statusParam as BookingStatus)
    : undefined;

  const bookings = await bookingService.listUserBookings(req.user.id, status);
  res.status(200).json({
    success: true,
    data: { bookings },
  });
});

export const listForRestaurant = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw new AppError('Authentication required.', 401);
  const statusParam = req.query.status as string | undefined;
  const status = BOOKING_STATUSES.includes(statusParam as BookingStatus)
    ? (statusParam as BookingStatus)
    : undefined;
  const date = typeof req.query.date === 'string' ? req.query.date : undefined;

  const bookings = await bookingService.listRestaurantBookings(
    getParam(req, 'restaurantId'),
    req.user.id,
    req.user.role,
    { status, date }
  );

  res.status(200).json({
    success: true,
    data: { bookings },
  });
});

export const updateStatus = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw new AppError('Authentication required.', 401);
  const booking = await bookingService.updateBookingStatus(
    getParam(req, 'id'),
    { id: req.user.id, role: req.user.role },
    req.body.status
  );
  res.status(200).json({
    success: true,
    data: { booking },
  });
});
