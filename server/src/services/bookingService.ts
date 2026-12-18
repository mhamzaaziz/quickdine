import { FilterQuery, Types } from 'mongoose';
import { Booking, type BookingOccasion, type BookingStatus, type IBooking } from '../models/Booking.js';
import { Restaurant } from '../models/Restaurant.js';
import { SlotLedger } from '../models/SlotLedger.js';
import { type UserRole } from '../models/User.js';
import { AppError } from '../utils/AppError.js';
import { generateBookingId } from '../utils/bookingId.js';
import { ensureSlotLedger } from './availabilityService.js';

export interface CreateBookingInput {
  restaurantId: string;
  date: string;
  timeSlot: string;
  guestCount: number;
  occasion?: BookingOccasion;
  specialRequests?: string;
}

export async function createBooking(userId: string, input: CreateBookingInput) {
  const isObjectId = Types.ObjectId.isValid(input.restaurantId);
  const restaurant = await Restaurant.findOne(
    isObjectId
      ? { $or: [{ _id: input.restaurantId }, { slug: input.restaurantId }] }
      : { slug: input.restaurantId }
  );

  if (!restaurant) {
    throw new AppError('Restaurant not found.', 404, 'RESTAURANT_NOT_FOUND');
  }

  // Block bookings on unapproved restaurants
  if (restaurant.approvalStatus !== 'approved') {
    throw new AppError(
      `Bookings are blocked because "${restaurant.name}" has status "${restaurant.approvalStatus}" and is not approved.`,
      403,
      'RESTAURANT_NOT_APPROVED'
    );
  }

  if (!restaurant.timeSlots.includes(input.timeSlot)) {
    throw new AppError(
      `Time slot ${input.timeSlot} is not offered by ${restaurant.name}.`,
      400,
      'INVALID_TIME_SLOT'
    );
  }

  if (input.guestCount > restaurant.seatCapacity) {
    throw new AppError(
      `Party size (${input.guestCount}) exceeds restaurant capacity (${restaurant.seatCapacity} seats).`,
      400,
      'EXCEEDS_CAPACITY'
    );
  }

  // Ensure ledger row exists & is initialized from confirmed bookings
  await ensureSlotLedger(restaurant._id, input.date, input.timeSlot);

  // Atomically reserve seats to prevent overbooking even under concurrent requests
  const updatedLedger = await SlotLedger.findOneAndUpdate(
    {
      restaurant: restaurant._id,
      date: input.date,
      timeSlot: input.timeSlot,
      bookedSeats: { $lte: restaurant.seatCapacity - input.guestCount },
    },
    {
      $inc: { bookedSeats: input.guestCount },
    },
    { new: true }
  );

  if (!updatedLedger) {
    const currentLedger = await SlotLedger.findOne({
      restaurant: restaurant._id,
      date: input.date,
      timeSlot: input.timeSlot,
    });
    const remaining = Math.max(0, restaurant.seatCapacity - (currentLedger?.bookedSeats ?? 0));
    throw new AppError(
      `Not enough seats available for ${input.date} at ${input.timeSlot}. Only ${remaining} seat(s) remaining.`,
      409,
      'INSUFFICIENT_SEATS',
      { remainingSeats: remaining, requestedSeats: input.guestCount }
    );
  }

  // Generate unique booking ID and create record; roll back slot reservation on failure
  try {
    let bookingId = generateBookingId(input.date);
    for (let attempt = 0; attempt < 3; attempt += 1) {
      const exists = await Booking.exists({ bookingId });
      if (!exists) break;
      bookingId = generateBookingId(input.date);
    }

    const booking = await Booking.create({
      bookingId,
      restaurant: restaurant._id,
      user: new Types.ObjectId(userId),
      date: input.date,
      timeSlot: input.timeSlot,
      guestCount: input.guestCount,
      occasion: input.occasion ?? 'none',
      specialRequests: input.specialRequests ?? '',
      status: 'confirmed',
    });

    return booking.populate([
      { path: 'restaurant', select: 'name slug cuisine city address coverImage seatCapacity' },
      { path: 'user', select: 'name email phone role' },
    ]);
  } catch (err) {
    await SlotLedger.updateOne(
      { restaurant: restaurant._id, date: input.date, timeSlot: input.timeSlot },
      { $inc: { bookedSeats: -input.guestCount } }
    );
    throw err;
  }
}

export async function listUserBookings(userId: string, status?: BookingStatus) {
  const query: FilterQuery<IBooking> = { user: new Types.ObjectId(userId) };
  if (status) {
    query.status = status;
  }

  return Booking.find(query)
    .populate('restaurant', 'name slug cuisine city address coverImage priceRange approvalStatus')
    .sort({ date: -1, timeSlot: -1, createdAt: -1 });
}

export async function listRestaurantBookings(
  restaurantId: string,
  requesterId: string,
  requesterRole: UserRole,
  filters: { status?: BookingStatus; date?: string }
) {
  const restaurant = await Restaurant.findById(restaurantId);
  if (!restaurant) {
    throw new AppError('Restaurant not found.', 404, 'RESTAURANT_NOT_FOUND');
  }

  if (requesterRole !== 'admin' && String(restaurant.owner) !== requesterId) {
    throw new AppError(
      'You do not have permission to view bookings for this restaurant.',
      403,
      'FORBIDDEN'
    );
  }

  const query: FilterQuery<IBooking> = { restaurant: restaurant._id };
  if (filters.status) {
    query.status = filters.status;
  }
  if (filters.date) {
    query.date = filters.date;
  }

  return Booking.find(query)
    .populate('user', 'name email phone')
    .populate('restaurant', 'name slug')
    .sort({ date: 1, timeSlot: 1, createdAt: -1 });
}

export async function updateBookingStatus(
  bookingIdentifier: string,
  requester: { id: string; role: UserRole },
  nextStatus: 'cancelled' | 'completed'
) {
  const isObjectId = Types.ObjectId.isValid(bookingIdentifier);
  const existing = await Booking.findOne(
    isObjectId
      ? { $or: [{ _id: bookingIdentifier }, { bookingId: bookingIdentifier }] }
      : { bookingId: bookingIdentifier }
  );

  if (!existing) {
    throw new AppError('Booking not found.', 404, 'BOOKING_NOT_FOUND');
  }

  const restaurant = await Restaurant.findById(existing.restaurant);
  const isCustomerOwner = String(existing.user) === requester.id;
  const isRestaurantOwner = restaurant && String(restaurant.owner) === requester.id;
  const isAdmin = requester.role === 'admin';

  if (nextStatus === 'completed') {
    if (!isRestaurantOwner && !isAdmin) {
      throw new AppError(
        'Only the restaurant owner or an admin can mark a booking as completed.',
        403,
        'FORBIDDEN'
      );
    }
  } else if (nextStatus === 'cancelled') {
    if (!isCustomerOwner && !isRestaurantOwner && !isAdmin) {
      throw new AppError('You do not have permission to cancel this booking.', 403, 'FORBIDDEN');
    }
  }

  if (existing.status !== 'confirmed') {
    throw new AppError(
      `Cannot transition booking from "${existing.status}" to "${nextStatus}".`,
      400,
      'INVALID_STATUS_TRANSITION'
    );
  }

  const updateFields: Partial<IBooking> = {
    status: nextStatus,
    ...(nextStatus === 'cancelled' ? { cancelledAt: new Date() } : { completedAt: new Date() }),
  };

  // Atomically guard transition so concurrent cancellations cannot double-release seats
  const updated = await Booking.findOneAndUpdate(
    { _id: existing._id, status: 'confirmed' },
    { $set: updateFields },
    { new: true }
  ).populate([
    { path: 'restaurant', select: 'name slug cuisine city address coverImage' },
    { path: 'user', select: 'name email phone' },
  ]);

  if (!updated) {
    throw new AppError('Booking status was already updated.', 409, 'BOOKING_ALREADY_UPDATED');
  }

  // Release seats in SlotLedger
  await ensureSlotLedger(existing.restaurant, existing.date, existing.timeSlot);
  const ledger = await SlotLedger.findOne({
    restaurant: existing.restaurant,
    date: existing.date,
    timeSlot: existing.timeSlot,
  });

  if (ledger) {
    ledger.bookedSeats = Math.max(0, ledger.bookedSeats - existing.guestCount);
    await ledger.save();
  }

  return updated;
}
