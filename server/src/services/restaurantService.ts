import { FilterQuery, Types } from 'mongoose';
import {
  Restaurant,
  DEFAULT_TIME_SLOTS,
  type IRestaurant,
  type PriceRange,
} from '../models/Restaurant.js';
import { Booking } from '../models/Booking.js';
import { type UserRole } from '../models/User.js';
import { AppError } from '../utils/AppError.js';
import { toSlug } from '../utils/slugify.js';
import { getRestaurantAvailability } from './availabilityService.js';

export interface CreateRestaurantInput {
  name: string;
  description: string;
  cuisine: string;
  city: string;
  address: string;
  phone?: string;
  priceRange?: PriceRange;
  seatCapacity: number;
  timeSlots?: string[];
  coverImage?: string;
  galleryImages?: string[];
}

export type UpdateRestaurantInput = Partial<CreateRestaurantInput>;

export interface RestaurantFilterQuery {
  q?: string;
  cuisine?: string;
  city?: string;
  priceRange?: PriceRange;
  date?: string;
}

async function generateUniqueSlug(name: string, excludeId?: string): Promise<string> {
  const base = toSlug(name);
  let candidate = base;
  let counter = 2;

  while (true) {
    const query: FilterQuery<IRestaurant> = { slug: candidate };
    if (excludeId) {
      query._id = { $ne: new Types.ObjectId(excludeId) };
    }
    const existing = await Restaurant.exists(query);
    if (!existing) {
      return candidate;
    }
    candidate = `${base}-${counter}`;
    counter += 1;
  }
}

function normalizeTimeSlots(slots?: string[]): string[] {
  const source = slots && slots.length > 0 ? slots : DEFAULT_TIME_SLOTS;
  return Array.from(new Set(source)).sort();
}

export async function listPublicRestaurants(filters: RestaurantFilterQuery) {
  const query: FilterQuery<IRestaurant> = { approvalStatus: 'approved' };

  if (filters.cuisine && filters.cuisine !== 'all') {
    query.cuisine = new RegExp(`^${filters.cuisine.trim()}$`, 'i');
  }
  if (filters.city && filters.city !== 'all') {
    query.city = new RegExp(`^${filters.city.trim()}$`, 'i');
  }
  if (filters.priceRange) {
    query.priceRange = filters.priceRange;
  }
  if (filters.q && filters.q.trim()) {
    const regex = new RegExp(filters.q.trim(), 'i');
    query.$or = [
      { name: regex },
      { cuisine: regex },
      { city: regex },
      { description: regex },
    ];
  }

  const restaurants = await Restaurant.find(query)
    .populate('owner', 'name email')
    .sort({ createdAt: -1 });

  const targetDate = filters.date ?? new Date().toISOString().slice(0, 10);

  const enriched = await Promise.all(
    restaurants.map(async (r) => {
      const availability = await getRestaurantAvailability(r, targetDate);
      const totalRemainingSeats = availability.reduce((sum, s) => sum + s.availableSeats, 0);
      return {
        ...r.toJSON(),
        todaySummary: {
          date: targetDate,
          openSlotsCount: availability.filter((s) => s.availableSeats > 0).length,
          totalRemainingSeats,
        },
      };
    })
  );

  return enriched;
}

export async function getRestaurantBySlugOrId(
  slugOrId: string,
  requester?: { id: string; role: UserRole }
) {
  const isObjectId = Types.ObjectId.isValid(slugOrId);
  const restaurant = await Restaurant.findOne(
    isObjectId ? { $or: [{ _id: slugOrId }, { slug: slugOrId }] } : { slug: slugOrId }
  ).populate('owner', 'name email');

  if (!restaurant) {
    throw new AppError('Restaurant not found.', 404, 'RESTAURANT_NOT_FOUND');
  }

  const isOwner = requester && String(restaurant.owner._id ?? restaurant.owner) === requester.id;
  const isAdmin = requester?.role === 'admin';

  if (restaurant.approvalStatus !== 'approved' && !isOwner && !isAdmin) {
    throw new AppError('Restaurant is not currently available.', 404, 'RESTAURANT_NOT_FOUND');
  }

  return restaurant;
}

export async function createRestaurant(ownerId: string, input: CreateRestaurantInput) {
  const slug = await generateUniqueSlug(input.name);
  const restaurant = await Restaurant.create({
    owner: new Types.ObjectId(ownerId),
    name: input.name,
    slug,
    description: input.description,
    cuisine: input.cuisine,
    city: input.city,
    address: input.address,
    phone: input.phone,
    priceRange: input.priceRange ?? '$$',
    seatCapacity: input.seatCapacity,
    timeSlots: normalizeTimeSlots(input.timeSlots),
    coverImage: input.coverImage || undefined,
    galleryImages: input.galleryImages ?? [],
    approvalStatus: 'pending',
  });

  return restaurant.populate('owner', 'name email');
}

export async function updateRestaurant(
  restaurantId: string,
  requesterId: string,
  requesterRole: UserRole,
  input: UpdateRestaurantInput
) {
  const restaurant = await Restaurant.findById(restaurantId);
  if (!restaurant) {
    throw new AppError('Restaurant not found.', 404, 'RESTAURANT_NOT_FOUND');
  }

  if (requesterRole !== 'admin' && String(restaurant.owner) !== requesterId) {
    throw new AppError('You do not have permission to edit this restaurant.', 403, 'FORBIDDEN');
  }

  if (input.name && input.name !== restaurant.name) {
    restaurant.name = input.name;
    restaurant.slug = await generateUniqueSlug(input.name, String(restaurant._id));
  }
  if (input.description !== undefined) restaurant.description = input.description;
  if (input.cuisine !== undefined) restaurant.cuisine = input.cuisine;
  if (input.city !== undefined) restaurant.city = input.city;
  if (input.address !== undefined) restaurant.address = input.address;
  if (input.phone !== undefined) restaurant.phone = input.phone;
  if (input.priceRange !== undefined) restaurant.priceRange = input.priceRange;
  if (input.seatCapacity !== undefined) restaurant.seatCapacity = input.seatCapacity;
  if (input.timeSlots !== undefined) restaurant.timeSlots = normalizeTimeSlots(input.timeSlots);
  if (input.coverImage !== undefined) restaurant.coverImage = input.coverImage;
  if (input.galleryImages !== undefined) restaurant.galleryImages = input.galleryImages;

  // If a previously rejected restaurant is updated by its owner, move back to pending review
  if (requesterRole === 'owner' && restaurant.approvalStatus === 'rejected') {
    restaurant.approvalStatus = 'pending';
    restaurant.rejectionReason = undefined;
  }

  await restaurant.save();
  return restaurant.populate('owner', 'name email');
}

export async function listOwnerRestaurants(ownerId: string) {
  const restaurants = await Restaurant.find({ owner: new Types.ObjectId(ownerId) }).sort({
    createdAt: -1,
  });

  const stats = await Booking.aggregate<{
    _id: { restaurant: Types.ObjectId; status: string };
    count: number;
    guests: number;
  }>([
    {
      $match: {
        restaurant: { $in: restaurants.map((r) => r._id) },
      },
    },
    {
      $group: {
        _id: { restaurant: '$restaurant', status: '$status' },
        count: { $sum: 1 },
        guests: { $sum: '$guestCount' },
      },
    },
  ]);

  return restaurants.map((restaurant) => {
    const matching = stats.filter(
      (s) => String(s._id.restaurant) === String(restaurant._id)
    );
    const confirmed = matching.find((m) => m._id.status === 'confirmed');
    const completed = matching.find((m) => m._id.status === 'completed');
    const cancelled = matching.find((m) => m._id.status === 'cancelled');

    return {
      ...restaurant.toJSON(),
      metrics: {
        confirmedBookings: confirmed?.count ?? 0,
        confirmedGuests: confirmed?.guests ?? 0,
        completedBookings: completed?.count ?? 0,
        cancelledBookings: cancelled?.count ?? 0,
      },
    };
  });
}
