import type { Request, Response } from 'express';
import { z } from 'zod';
import { APPROVAL_STATUSES, type ApprovalStatus } from '../models/Restaurant.js';
import { BOOKING_STATUSES, type BookingStatus } from '../models/Booking.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { AppError } from '../utils/AppError.js';
import { getParam } from '../utils/http.js';
import * as adminService from '../services/adminService.js';

export const reviewRestaurantSchema = z.object({
  approvalStatus: z.enum(['approved', 'rejected']),
  rejectionReason: z.string().trim().max(500).optional(),
});

export const getStats = asyncHandler(async (_req: Request, res: Response) => {
  const stats = await adminService.getAdminStats();
  res.status(200).json({
    success: true,
    data: { stats },
  });
});

export const listRestaurants = asyncHandler(async (req: Request, res: Response) => {
  const statusParam = req.query.status as string | undefined;
  const status = APPROVAL_STATUSES.includes(statusParam as ApprovalStatus)
    ? (statusParam as ApprovalStatus)
    : undefined;

  const restaurants = await adminService.listAdminRestaurants(status);
  res.status(200).json({
    success: true,
    data: { restaurants },
  });
});

export const reviewRestaurant = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw new AppError('Authentication required.', 401);
  const restaurant = await adminService.reviewRestaurantApproval(
    getParam(req, 'id'),
    req.user.id,
    req.body.approvalStatus,
    req.body.rejectionReason
  );
  res.status(200).json({
    success: true,
    data: { restaurant },
  });
});

export const listUsers = asyncHandler(async (_req: Request, res: Response) => {
  const users = await adminService.listAdminUsers();
  res.status(200).json({
    success: true,
    data: { users },
  });
});

export const listBookings = asyncHandler(async (req: Request, res: Response) => {
  const statusParam = req.query.status as string | undefined;
  const status = BOOKING_STATUSES.includes(statusParam as BookingStatus)
    ? (statusParam as BookingStatus)
    : undefined;

  const bookings = await adminService.listAdminBookings(status);
  res.status(200).json({
    success: true,
    data: { bookings },
  });
});
