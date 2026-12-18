import { Types } from 'mongoose';
import { Booking } from '../models/Booking.js';
import { type IRestaurant } from '../models/Restaurant.js';
import { SlotLedger } from '../models/SlotLedger.js';

export interface SlotAvailability {
  timeSlot: string;
  seatCapacity: number;
  bookedSeats: number;
  availableSeats: number;
  isAvailable: boolean;
}

export async function computeBookedSeatsForSlot(
  restaurantId: Types.ObjectId | string,
  date: string,
  timeSlot: string
): Promise<number> {
  const oid = typeof restaurantId === 'string' ? new Types.ObjectId(restaurantId) : restaurantId;
  const agg = await Booking.aggregate<{ totalGuests: number }>([
    {
      $match: {
        restaurant: oid,
        date,
        timeSlot,
        status: 'confirmed',
      },
    },
    {
      $group: {
        _id: null,
        totalGuests: { $sum: '$guestCount' },
      },
    },
  ]);

  return agg[0]?.totalGuests ?? 0;
}

export async function ensureSlotLedger(
  restaurantId: Types.ObjectId | string,
  date: string,
  timeSlot: string
): Promise<void> {
  const oid = typeof restaurantId === 'string' ? new Types.ObjectId(restaurantId) : restaurantId;
  const existing = await SlotLedger.findOne({ restaurant: oid, date, timeSlot });
  if (existing) {
    return;
  }

  const confirmedSeats = await computeBookedSeatsForSlot(oid, date, timeSlot);
  try {
    await SlotLedger.updateOne(
      { restaurant: oid, date, timeSlot },
      { $setOnInsert: { bookedSeats: confirmedSeats } },
      { upsert: true }
    );
  } catch (err: unknown) {
    // Ignore concurrent upsert race duplicate key
    if (
      typeof err === 'object' &&
      err !== null &&
      'code' in err &&
      (err as { code?: number }).code === 11000
    ) {
      return;
    }
    throw err;
  }
}

export async function getRestaurantAvailability(
  restaurant: Pick<IRestaurant, 'seatCapacity' | 'timeSlots'> & { _id: Types.ObjectId | string },
  date: string,
  partySize = 1
): Promise<SlotAvailability[]> {
  const oid =
    typeof restaurant._id === 'string' ? new Types.ObjectId(restaurant._id) : restaurant._id;

  const agg = await Booking.aggregate<{ _id: string; bookedSeats: number }>([
    {
      $match: {
        restaurant: oid,
        date,
        status: 'confirmed',
      },
    },
    {
      $group: {
        _id: '$timeSlot',
        bookedSeats: { $sum: '$guestCount' },
      },
    },
  ]);

  const bookedMap = new Map<string, number>();
  for (const row of agg) {
    bookedMap.set(row._id, row.bookedSeats);
  }

  return restaurant.timeSlots.map((slot) => {
    const bookedSeats = bookedMap.get(slot) ?? 0;
    const availableSeats = Math.max(0, restaurant.seatCapacity - bookedSeats);
    return {
      timeSlot: slot,
      seatCapacity: restaurant.seatCapacity,
      bookedSeats,
      availableSeats,
      isAvailable: availableSeats >= partySize,
    };
  });
}
