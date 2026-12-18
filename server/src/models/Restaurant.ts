import mongoose, { Schema, type Document, type Model, type Types } from 'mongoose';

export const APPROVAL_STATUSES = ['pending', 'approved', 'rejected'] as const;
export type ApprovalStatus = (typeof APPROVAL_STATUSES)[number];

export const PRICE_RANGES = ['$', '$$', '$$$', '$$$$'] as const;
export type PriceRange = (typeof PRICE_RANGES)[number];

export interface IRestaurant {
  owner: Types.ObjectId;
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
  reviewedBy?: Types.ObjectId;
  reviewedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export type RestaurantDocument = Document<unknown, object, IRestaurant> & IRestaurant;

export const DEFAULT_TIME_SLOTS = [
  '12:00',
  '13:30',
  '17:30',
  '19:00',
  '20:30',
  '22:00',
];

const restaurantSchema = new Schema<IRestaurant>(
  {
    owner: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Restaurant name is required'],
      trim: true,
      minlength: [2, 'Restaurant name must be at least 2 characters'],
      maxlength: [120, 'Restaurant name cannot exceed 120 characters'],
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
      maxlength: [1500, 'Description cannot exceed 1500 characters'],
    },
    cuisine: {
      type: String,
      required: [true, 'Cuisine type is required'],
      trim: true,
      index: true,
    },
    city: {
      type: String,
      required: [true, 'City is required'],
      trim: true,
      index: true,
    },
    address: {
      type: String,
      required: [true, 'Address is required'],
      trim: true,
      maxlength: 250,
    },
    phone: {
      type: String,
      trim: true,
      maxlength: 30,
    },
    priceRange: {
      type: String,
      enum: PRICE_RANGES,
      default: '$$',
    },
    seatCapacity: {
      type: Number,
      required: [true, 'Seat capacity is required'],
      min: [1, 'Seat capacity must be at least 1'],
      max: [1000, 'Seat capacity cannot exceed 1000'],
    },
    timeSlots: {
      type: [String],
      default: () => [...DEFAULT_TIME_SLOTS],
      validate: {
        validator: (slots: string[]) =>
          Array.isArray(slots) &&
          slots.length > 0 &&
          slots.every((s) => /^([01]\d|2[0-3]):[0-5]\d$/.test(s)),
        message: 'Time slots must be non-empty HH:mm (24-hour) strings',
      },
    },
    coverImage: {
      type: String,
      default:
        'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=1200&q=80',
    },
    galleryImages: {
      type: [String],
      default: [],
    },
    approvalStatus: {
      type: String,
      enum: APPROVAL_STATUSES,
      default: 'pending',
      index: true,
    },
    rejectionReason: {
      type: String,
      trim: true,
      maxlength: 500,
    },
    reviewedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
    },
    reviewedAt: {
      type: Date,
    },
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

restaurantSchema.index({ name: 'text', cuisine: 'text', city: 'text', description: 'text' });

export const Restaurant =
  (mongoose.models.Restaurant as Model<IRestaurant>) ||
  mongoose.model<IRestaurant>('Restaurant', restaurantSchema);
