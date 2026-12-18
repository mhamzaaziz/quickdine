import { Types } from 'mongoose';
import { Booking, type BookingStatus } from '../models/Booking.js';
import { Restaurant, type ApprovalStatus } from '../models/Restaurant.js';
import { User } from '../models/User.js';
import { AppError } from '../utils/AppError.js';

export async function getAdminStats() {
  const [
    userCounts,
    restaurantCounts,
    bookingCounts,
    confirmedCoversAgg,
  ] = await Promise.all([
    User.aggregate<{ _id: string; count: number }>([
      { $group: { _id: '$role', count: { $sum: 1 } } },
    ]),
    Restaurant.aggregate<{ _id: string; count: number }>([
      { $group: { _id: '$approvalStatus', count: { $sum: 1 } } },
    ]),
    Booking.aggregate<{ _id: string; count: number }>([
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    Booking.aggregate<{ totalCovers: number }>([
      { $match: { status: { $in: ['confirmed', 'completed'] } } },
      { $group: { _id: null, totalCovers: { $sum: '$guestCount' } } },
    ]),
  ]);

  const toMap = (rows: Array<{ _id: string; count: number }>) =>
    Object.fromEntries(rows.map((r) => [r._id, r.count]));

  const users = toMap(userCounts);
  const restaurants = toMap(restaurantCounts);
  const bookings = toMap(bookingCounts);

  return {
    users: {
      total: (users.user ?? 0) + (users.owner ?? 0) + (users.admin ?? 0),
      customers: users.user ?? 0,
      owners: users.owner ?? 0,
      admins: users.admin ?? 0,
    },
    restaurants: {
      total: (restaurants.pending ?? 0) + (restaurants.approved ?? 0) + (restaurants.rejected ?? 0),
      pending: restaurants.pending ?? 0,
      approved: restaurants.approved ?? 0,
      rejected: restaurants.rejected ?? 0,
    },
    bookings: {
      total: (bookings.confirmed ?? 0) + (bookings.cancelled ?? 0) + (bookings.completed ?? 0),
      confirmed: bookings.confirmed ?? 0,
      completed: bookings.completed ?? 0,
      cancelled: bookings.cancelled ?? 0,
      totalCovers: confirmedCoversAgg[0]?.totalCovers ?? 0,
    },
  };
}

export async function listAdminRestaurants(approvalStatus?: ApprovalStatus) {
  const query = approvalStatus ? { approvalStatus } : {};
  return Restaurant.find(query)
    .populate('owner', 'name email phone')
    .populate('reviewedBy', 'name email')
    .sort({ createdAt: -1 });
}

export async function reviewRestaurantApproval(
  restaurantId: string,
  adminId: string,
  approvalStatus: 'approved' | 'rejected',
  rejectionReason?: string
) {
  const restaurant = await Restaurant.findById(restaurantId);
  if (!restaurant) {
    throw new AppError('Restaurant not found.', 404, 'RESTAURANT_NOT_FOUND');
  }

  restaurant.approvalStatus = approvalStatus;
  restaurant.reviewedBy = new Types.ObjectId(adminId);
  restaurant.reviewedAt = new Date();
  restaurant.rejectionReason =
    approvalStatus === 'rejected' ? rejectionReason?.trim() || 'Does not meet listing criteria.' : undefined;

  await restaurant.save();
  return restaurant.populate([
    { path: 'owner', select: 'name email phone' },
    { path: 'reviewedBy', select: 'name email' },
  ]);
}

export async function listAdminUsers() {
  return User.find().sort({ createdAt: -1 });
}

export async function listAdminBookings(status?: BookingStatus) {
  const query = status ? { status } : {};
  return Booking.find(query)
    .populate('restaurant', 'name slug city approvalStatus')
    .populate('user', 'name email role')
    .sort({ createdAt: -1 })
    .limit(100);
}
