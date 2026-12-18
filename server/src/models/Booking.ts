import mongoose, { Schema, type Document, type Model, type Types } from 'mongoose';

export const BOOKING_STATUSES = ['confirmed', 'cancelled', 'completed'] as const;
export type BookingStatus = (typeof BOOKING_STATUSES)[number];

export const BOOKING_OCCASIONS = [
  'none',
  'birthday',
  'anniversary',
  'date_night',
  'business',
  'celebration',
  'family_gathering',
] as const;
export type BookingOccasion = (typeof BOOKING_OCCASIONS)[number];

export interface IBooking {
  bookingId: string;
  restaurant: Types.ObjectId;
  user: Types.ObjectId;
  date: string; // YYYY-MM-DD
  timeSlot: string; // HH:mm
  guestCount: number;
  occasion: BookingOccasion;
  specialRequests?: string;
  status: BookingStatus;
  cancelledAt?: Date;
  completedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export type BookingDocument = Document<unknown, object, IBooking> & IBooking;

const bookingSchema = new Schema<IBooking>(
  {
    bookingId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    restaurant: {
      type: Schema.Types.ObjectId,
      ref: 'Restaurant',
      required: true,
      index: true,
    },
    user: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    date: {
      type: String,
      required: true,
      match: [/^\d{4}-\d{2}-\d{2}$/, 'Date must be formatted as YYYY-MM-DD'],
      index: true,
    },
    timeSlot: {
      type: String,
      required: true,
      match: [/^([01]\d|2[0-3]):[0-5]\d$/, 'Time slot must be formatted as HH:mm'],
    },
    guestCount: {
      type: Number,
      required: true,
      min: [1, 'At least 1 guest is required'],
      max: [100, 'Guest count cannot exceed 100'],
    },
    occasion: {
      type: String,
      enum: BOOKING_OCCASIONS,
      default: 'none',
    },
    specialRequests: {
      type: String,
      trim: true,
      maxlength: [500, 'Special requests cannot exceed 500 characters'],
      default: '',
    },
    status: {
      type: String,
      enum: BOOKING_STATUSES,
      default: 'confirmed',
      index: true,
    },
    cancelledAt: Date,
    completedAt: Date,
  },
  {
    timestamps: true,
    toJSON: {
      transform: (_doc, ret: Record<string, unknown>) => {
        delete ret.__v;
        return ret;
      },
    },
  }
);

bookingSchema.index({ restaurant: 1, date: 1, timeSlot: 1, status: 1 });
bookingSchema.index({ user: 1, createdAt: -1 });

export const Booking =
  (mongoose.models.Booking as Model<IBooking>) ||
  mongoose.model<IBooking>('Booking', bookingSchema);
