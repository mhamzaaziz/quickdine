export type UserRole = 'user' | 'owner' | 'admin';
export type ApprovalStatus = 'pending' | 'approved' | 'rejected';
export type BookingStatus = 'confirmed' | 'cancelled' | 'completed';
export type PriceRange = '$' | '$$' | '$$$' | '$$$$';

export type BookingOccasion =
  | 'none'
  | 'birthday'
  | 'anniversary'
  | 'date_night'
  | 'business'
  | 'celebration'
  | 'family_gathering';

export interface User {
  id?: string;
  _id?: string;
  name: string;
  email: string;
  role: UserRole;
  phone?: string;
  createdAt?: string;
}

export interface Restaurant {
  _id: string;
  owner: User | string;
  name: string;
  slug: string;
  description: string;
  cuisine: string;
  city: string;
  address: string;
  phone?: string;
  priceRange: PriceRange;
  seatCapacity: number;
  timeSlots: string[];
  coverImage: string;
  galleryImages: string[];
  approvalStatus: ApprovalStatus;
  rejectionReason?: string;
  reviewedAt?: string;
  createdAt: string;
  todaySummary?: {
    date: string;
    openSlotsCount: number;
    totalRemainingSeats: number;
  };
  metrics?: {
    confirmedBookings: number;
    confirmedGuests: number;
    completedBookings: number;
    cancelledBookings: number;
  };
}

export interface SlotAvailability {
  timeSlot: string;
  seatCapacity: number;
  bookedSeats: number;
  availableSeats: number;
  isAvailable: boolean;
}

export interface Booking {
  _id: string;
  bookingId: string;
  restaurant: Restaurant | string;
  user: User | string;
  date: string;
  timeSlot: string;
  guestCount: number;
  occasion: BookingOccasion;
  specialRequests?: string;
  status: BookingStatus;
  cancelledAt?: string;
  completedAt?: string;
  createdAt: string;
}

export interface AdminStats {
  users: {
    total: number;
    customers: number;
    owners: number;
    admins: number;
  };
  restaurants: {
    total: number;
    pending: number;
    approved: number;
    rejected: number;
  };
  bookings: {
    total: number;
    confirmed: number;
    completed: number;
    cancelled: number;
    totalCovers: number;
  };
}
