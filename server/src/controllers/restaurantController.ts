import type { Request, Response } from 'express';
import { z } from 'zod';
import { PRICE_RANGES } from '../models/Restaurant.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { AppError } from '../utils/AppError.js';
import { getParam } from '../utils/http.js';
import * as restaurantService from '../services/restaurantService.js';
import * as availabilityService from '../services/availabilityService.js';

const timeSlotRegex = /^([01]\d|2[0-3]):[0-5]\d$/;

export const createRestaurantSchema = z.object({
  name: z.string().trim().min(2).max(120),
  description: z.string().trim().min(10).max(1500),
  cuisine: z.string().trim().min(2).max(60),
  city: z.string().trim().min(2).max(80),
  address: z.string().trim().min(5).max(250),
  phone: z.string().trim().max(30).optional(),
  priceRange: z.enum(PRICE_RANGES).optional().default('$$'),
  seatCapacity: z.coerce.number().int().min(1).max(1000),
  timeSlots: z.array(z.string().regex(timeSlotRegex, 'Time slot must be HH:mm')).min(1).optional(),
  coverImage: z.string().trim().optional(),
  galleryImages: z.array(z.string().trim()).max(8).optional(),
});

export const updateRestaurantSchema = createRestaurantSchema.partial();

export const listPublic = asyncHandler(async (req: Request, res: Response) => {
  const { q, cuisine, city, priceRange, date } = req.query as Record<string, string | undefined>;
  const restaurants = await restaurantService.listPublicRestaurants({
    q,
    cuisine,
    city,
    priceRange: PRICE_RANGES.includes(priceRange as (typeof PRICE_RANGES)[number])
      ? (priceRange as (typeof PRICE_RANGES)[number])
      : undefined,
    date,
  });

  res.status(200).json({
    success: true,
    data: { restaurants },
  });
});

export const getBySlug = asyncHandler(async (req: Request, res: Response) => {
  const restaurant = await restaurantService.getRestaurantBySlugOrId(
    getParam(req, 'slug'),
    req.user ? { id: req.user.id, role: req.user.role } : undefined
  );
  res.status(200).json({
    success: true,
    data: { restaurant },
  });
});

export const getAvailability = asyncHandler(async (req: Request, res: Response) => {
  const date =
    typeof req.query.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(req.query.date)
      ? req.query.date
      : new Date().toISOString().slice(0, 10);
  const partySize = Math.max(1, Number(req.query.guests ?? 1) || 1);

  const restaurant = await restaurantService.getRestaurantBySlugOrId(
    getParam(req, 'slug'),
    req.user ? { id: req.user.id, role: req.user.role } : undefined
  );

  const slots = await availabilityService.getRestaurantAvailability(restaurant, date, partySize);

  res.status(200).json({
    success: true,
    data: {
      restaurantId: String(restaurant._id),
      slug: restaurant.slug,
      approvalStatus: restaurant.approvalStatus,
      date,
      partySize,
      seatCapacity: restaurant.seatCapacity,
      slots,
    },
  });
});

export const create = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw new AppError('Authentication required.', 401);
  const restaurant = await restaurantService.createRestaurant(req.user.id, req.body);
  res.status(201).json({
    success: true,
    data: { restaurant },
  });
});

export const update = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw new AppError('Authentication required.', 401);
  const restaurant = await restaurantService.updateRestaurant(
    getParam(req, 'id'),
    req.user.id,
    req.user.role,
    req.body
  );
  res.status(200).json({
    success: true,
    data: { restaurant },
  });
});

export const listMine = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw new AppError('Authentication required.', 401);
  const restaurants = await restaurantService.listOwnerRestaurants(req.user.id);
  res.status(200).json({
    success: true,
    data: { restaurants },
  });
});
