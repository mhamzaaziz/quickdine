import { Booking } from '../models/Booking.js';
import { Restaurant } from '../models/Restaurant.js';
import { SlotLedger } from '../models/SlotLedger.js';
import { User } from '../models/User.js';

function offsetDate(daysFromToday: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysFromToday);
  return d.toISOString().slice(0, 10);
}

export async function seedDatabase(options: { reset?: boolean } = {}) {
  const { reset = true } = options;

  if (reset) {
    await Promise.all([
      Booking.deleteMany({}),
      SlotLedger.deleteMany({}),
      Restaurant.deleteMany({}),
      User.deleteMany({}),
    ]);
  }

  const admin = await User.create({
    name: 'Elena Vance',
    email: 'admin@quickdine.io',
    password: 'Password123!',
    role: 'admin',
    phone: '+1-415-555-0100',
  });

  const owner1 = await User.create({
    name: 'Marco Rossi',
    email: 'marco@quickdine.io',
    password: 'Password123!',
    role: 'owner',
    phone: '+1-415-555-0101',
  });

  const owner2 = await User.create({
    name: 'Kenji Takahashi',
    email: 'kenji@quickdine.io',
    password: 'Password123!',
    role: 'owner',
    phone: '+1-415-555-0102',
  });

  const diner1 = await User.create({
    name: 'Sophia Chen',
    email: 'sophia@quickdine.io',
    password: 'Password123!',
    role: 'user',
    phone: '+1-415-555-0103',
  });

  const diner2 = await User.create({
    name: 'Liam Carter',
    email: 'liam@quickdine.io',
    password: 'Password123!',
    role: 'user',
    phone: '+1-415-555-0104',
  });

  const restaurants = await Restaurant.create([
    {
      owner: owner1._id,
      name: 'Osteria Solare',
      slug: 'osteria-solare',
      description:
        'Handmade Roman pastas, wood-fired coastal seafood, and an intimate biodynamic cellar in the heart of North Beach.',
      cuisine: 'Italian',
      city: 'San Francisco',
      address: '412 Columbus Ave, San Francisco, CA',
      phone: '+1-415-555-0211',
      priceRange: '$$$',
      seatCapacity: 24,
      timeSlots: ['17:30', '19:00', '20:30', '22:00'],
      coverImage:
        'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=1200&q=80',
      galleryImages: [
        'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=1000&q=80',
        'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&w=1000&q=80',
      ],
      approvalStatus: 'approved',
      reviewedBy: admin._id,
      reviewedAt: new Date(),
    },
    {
      owner: owner2._id,
      name: 'Kurogane Robata',
      slug: 'kurogane-robata',
      description:
        'Binchotan-charred seasonal skewers, dry-aged nigiri, and rare Kyoto sakes served around a glowing open hearth.',
      cuisine: 'Japanese',
      city: 'San Francisco',
      address: '890 Valencia St, San Francisco, CA',
      phone: '+1-415-555-0212',
      priceRange: '$$$$',
      seatCapacity: 18,
      timeSlots: ['18:00', '19:30', '21:00'],
      coverImage:
        'https://images.unsplash.com/photo-1579027989536-b7b1f875659b?auto=format&fit=crop&w=1200&q=80',
      galleryImages: [
        'https://images.unsplash.com/photo-1553621042-f6e147245754?auto=format&fit=crop&w=1000&q=80',
      ],
      approvalStatus: 'approved',
      reviewedBy: admin._id,
      reviewedAt: new Date(),
    },
    {
      owner: owner1._id,
      name: 'Casa Marigold',
      slug: 'casa-marigold',
      description:
        'Heirloom masa tortillas, coastal aguachile, and smoky Oaxacan moles paired with small-batch agave spirits.',
      cuisine: 'Mexican',
      city: 'Austin',
      address: '1204 S Congress Ave, Austin, TX',
      phone: '+1-512-555-0314',
      priceRange: '$$',
      seatCapacity: 32,
      timeSlots: ['12:00', '13:30', '17:30', '19:00', '20:30'],
      coverImage:
        'https://images.unsplash.com/photo-1552566626-52f8b828add9?auto=format&fit=crop&w=1200&q=80',
      galleryImages: [],
      approvalStatus: 'approved',
      reviewedBy: admin._id,
      reviewedAt: new Date(),
    },
    {
      owner: owner2._id,
      name: 'Bistro Lorette',
      slug: 'bistro-lorette',
      description:
        'Classic Lyon-style brasseries fare with crispy duck confit, warm gougères, and late-night French onion soup.',
      cuisine: 'French',
      city: 'New York',
      address: '218 Crosby St, New York, NY',
      phone: '+1-212-555-0418',
      priceRange: '$$$',
      seatCapacity: 28,
      timeSlots: ['12:30', '18:00', '19:30', '21:00'],
      coverImage:
        'https://images.unsplash.com/photo-1550966871-3ed3cdb5ed0c?auto=format&fit=crop&w=1200&q=80',
      galleryImages: [],
      approvalStatus: 'approved',
      reviewedBy: admin._id,
      reviewedAt: new Date(),
    },
    {
      owner: owner1._id,
      name: 'Saffron & Ember',
      slug: 'saffron-and-ember',
      description:
        'Modern Levantine charcoal grill featuring smoked lamb shoulder, charred halloumi, and pistachio baklava.',
      cuisine: 'Mediterranean',
      city: 'Chicago',
      address: '742 W Fulton Market, Chicago, IL',
      phone: '+1-312-555-0519',
      priceRange: '$$$',
      seatCapacity: 22,
      timeSlots: ['17:30', '19:00', '20:30'],
      coverImage:
        'https://images.unsplash.com/photo-1544148103-0773bf10d330?auto=format&fit=crop&w=1200&q=80',
      galleryImages: [],
      approvalStatus: 'pending',
    },
    {
      owner: owner2._id,
      name: 'Velvet Noodle Lab',
      slug: 'velvet-noodle-lab',
      description:
        'Experimental hand-pulled noodle counter currently updating seating and safety permits.',
      cuisine: 'Asian Fusion',
      city: 'Seattle',
      address: '305 Pine St, Seattle, WA',
      priceRange: '$',
      seatCapacity: 14,
      timeSlots: ['12:00', '18:00', '19:30'],
      coverImage:
        'https://images.unsplash.com/photo-1559339352-11d035aa65de?auto=format&fit=crop&w=1200&q=80',
      galleryImages: [],
      approvalStatus: 'rejected',
      rejectionReason: 'Please provide finalized fire-marshal seat capacity documentation.',
      reviewedBy: admin._id,
      reviewedAt: new Date(),
    },
  ]);

  const today = offsetDate(0);
  const tomorrow = offsetDate(1);
  const yesterday = offsetDate(-2);

  const osteria = restaurants[0];
  const kurogane = restaurants[1];
  const marigold = restaurants[2];

  const bookings = await Booking.create([
    {
      bookingId: `QD-${today.replace(/-/g, '')}-A1B2C3`,
      restaurant: osteria._id,
      user: diner1._id,
      date: today,
      timeSlot: '19:00',
      guestCount: 6,
      occasion: 'anniversary',
      specialRequests: 'Corner booth near the window if available.',
      status: 'confirmed',
    },
    {
      bookingId: `QD-${today.replace(/-/g, '')}-D4E5F6`,
      restaurant: osteria._id,
      user: diner2._id,
      date: today,
      timeSlot: '19:00',
      guestCount: 10,
      occasion: 'business',
      specialRequests: 'Quiet table for team dinner; one vegetarian guest.',
      status: 'confirmed',
    },
    {
      bookingId: `QD-${tomorrow.replace(/-/g, '')}-G7H8I9`,
      restaurant: kurogane._id,
      user: diner1._id,
      date: tomorrow,
      timeSlot: '19:30',
      guestCount: 4,
      occasion: 'birthday',
      specialRequests: 'Chef counter seating preferred; peanut allergy.',
      status: 'confirmed',
    },
    {
      bookingId: `QD-${yesterday.replace(/-/g, '')}-J1K2L3`,
      restaurant: marigold._id,
      user: diner1._id,
      date: yesterday,
      timeSlot: '19:00',
      guestCount: 2,
      occasion: 'date_night',
      specialRequests: 'Patio heater nearby.',
      status: 'completed',
      completedAt: new Date(),
    },
    {
      bookingId: `QD-${tomorrow.replace(/-/g, '')}-M4N5O6`,
      restaurant: marigold._id,
      user: diner2._id,
      date: tomorrow,
      timeSlot: '20:30',
      guestCount: 5,
      occasion: 'celebration',
      specialRequests: '',
      status: 'cancelled',
      cancelledAt: new Date(),
    },
  ]);

  // Sync SlotLedger for confirmed bookings
  const confirmedSlots = new Map<string, { restaurant: typeof osteria._id; date: string; timeSlot: string; bookedSeats: number }>();
  for (const b of bookings) {
    if (b.status !== 'confirmed') continue;
    const key = `${String(b.restaurant)}_${b.date}_${b.timeSlot}`;
    const existing = confirmedSlots.get(key);
    if (existing) {
      existing.bookedSeats += b.guestCount;
    } else {
      confirmedSlots.set(key, {
        restaurant: b.restaurant,
        date: b.date,
        timeSlot: b.timeSlot,
        bookedSeats: b.guestCount,
      });
    }
  }

  if (confirmedSlots.size > 0) {
    await SlotLedger.insertMany(Array.from(confirmedSlots.values()));
  }

  return {
    usersCount: 5,
    restaurantsCount: restaurants.length,
    bookingsCount: bookings.length,
  };
}

export async function seedDatabaseIfEmpty() {
  const userCount = await User.countDocuments();
  if (userCount === 0) {
    const summary = await seedDatabase({ reset: false });
    console.log('[seed] Populated empty database:', summary);
  }
}
