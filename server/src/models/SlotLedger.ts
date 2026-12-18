import mongoose, { Schema, type Model, type Types } from 'mongoose';

export interface ISlotLedger {
  restaurant: Types.ObjectId;
  date: string;
  timeSlot: string;
  bookedSeats: number;
  updatedAt: Date;
}

const slotLedgerSchema = new Schema<ISlotLedger>(
  {
    restaurant: {
      type: Schema.Types.ObjectId,
      ref: 'Restaurant',
      required: true,
    },
    date: {
      type: String,
      required: true,
    },
    timeSlot: {
      type: String,
      required: true,
    },
    bookedSeats: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
    },
  },
  {
    timestamps: { createdAt: false, updatedAt: true },
  }
);

slotLedgerSchema.index({ restaurant: 1, date: 1, timeSlot: 1 }, { unique: true });

export const SlotLedger =
  (mongoose.models.SlotLedger as Model<ISlotLedger>) ||
  mongoose.model<ISlotLedger>('SlotLedger', slotLedgerSchema);
