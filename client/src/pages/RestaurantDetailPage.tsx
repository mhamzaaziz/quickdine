import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  MapPin,
  Phone,
  Users,
  Calendar,
  Clock,
  CheckCircle2,
  AlertCircle,
  ArrowLeft,
  Sparkles,
} from 'lucide-react';
import { apiRequest, resolveMediaUrl } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { StatusBadge } from '../components/StatusBadge';
import { formatPriceRange } from '../utils/formatPrice';
import type { Booking, BookingOccasion, Restaurant, SlotAvailability } from '../types';

const OCCASIONS: { value: BookingOccasion; label: string }[] = [
  { value: 'none', label: 'Regular dining' },
  { value: 'date_night', label: 'Date night' },
  { value: 'birthday', label: 'Birthday' },
  { value: 'anniversary', label: 'Anniversary' },
  { value: 'business', label: 'Business dinner' },
  { value: 'celebration', label: 'Celebration' },
  { value: 'family_gathering', label: 'Family gathering' },
];

export function RestaurantDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [restaurant, setRestaurant] = useState<Restaurant | null>(null);
  const [slots, setSlots] = useState<SlotAvailability[]>([]);
  const [loading, setLoading] = useState(true);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [guestCount, setGuestCount] = useState(2);
  const [selectedSlot, setSelectedSlot] = useState<string>('');
  const [occasion, setOccasion] = useState<BookingOccasion>('none');
  const [specialRequests, setSpecialRequests] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [bookingError, setBookingError] = useState<string | null>(null);
  const [confirmedBooking, setConfirmedBooking] = useState<Booking | null>(null);

  useEffect(() => {
    let active = true;
    const loadRestaurant = async () => {
      if (!slug) return;
      setLoading(true);
      setError(null);
      try {
        const data = await apiRequest<{ restaurant: Restaurant }>(`/restaurants/${slug}`);
        if (active) {
          setRestaurant(data.restaurant);
        }
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to load restaurant.');
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    void loadRestaurant();
    return () => {
      active = false;
    };
  }, [slug]);

  const loadAvailability = useCallback(async () => {
    if (!slug) return;
    setSlotsLoading(true);
    try {
      const data = await apiRequest<{ slots: SlotAvailability[] }>(
        `/restaurants/${slug}/availability?date=${date}&guests=${guestCount}`
      );
      setSlots(data.slots);
      setSelectedSlot((prev) => {
        const stillValid = data.slots.find((s) => s.timeSlot === prev && s.isAvailable);
        if (stillValid) return prev;
        return data.slots.find((s) => s.isAvailable)?.timeSlot ?? '';
      });
    } catch {
      setSlots([]);
    } finally {
      setSlotsLoading(false);
    }
  }, [slug, date, guestCount]);

  useEffect(() => {
    if (restaurant) {
      void loadAvailability();
    }
  }, [restaurant, loadAvailability]);

  const handleBook = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) {
      navigate('/login', { state: { from: location.pathname } });
      return;
    }
    if (!restaurant || !selectedSlot) return;

    setSubmitting(true);
    setBookingError(null);
    try {
      const data = await apiRequest<{ booking: Booking }>('/bookings', {
        method: 'POST',
        body: JSON.stringify({
          restaurantId: restaurant._id,
          date,
          timeSlot: selectedSlot,
          guestCount,
          occasion,
          specialRequests,
        }),
      });
      setConfirmedBooking(data.booking);
      setSpecialRequests('');
      await loadAvailability();
    } catch (err) {
      setBookingError(err instanceof Error ? err.message : 'Booking failed.');
      await loadAvailability();
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-12">
        <div className="h-96 animate-pulse rounded-3xl bg-[#EFE9E0]" />
      </div>
    );
  }

  if (error || !restaurant) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <AlertCircle className="mx-auto h-10 w-10 text-[#B84A27]" />
        <h2 className="mt-3 font-display text-2xl font-semibold">Restaurant Unavailable</h2>
        <p className="mt-2 text-sm text-[#57534E]">{error ?? 'Restaurant not found.'}</p>
        <Link
          to="/"
          className="mt-5 inline-flex items-center gap-1.5 rounded-full bg-[#1C1917] px-5 py-2 text-sm font-semibold text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to discover
        </Link>
      </div>
    );
  }

  const isApproved = restaurant.approvalStatus === 'approved';

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-[#57534E] hover:text-[#1C1917]"
      >
        <ArrowLeft className="h-4 w-4" />
        All restaurants
      </Link>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left: Restaurant Details */}
        <div className="lg:col-span-7 space-y-6">
          <div className="overflow-hidden rounded-3xl border border-[#E6DFD3] bg-white shadow-xs">
            <div className="relative h-72 sm:h-96 bg-[#EFE9E0]">
              <img
                src={resolveMediaUrl(restaurant.coverImage)}
                alt={restaurant.name}
                className="h-full w-full object-cover"
              />
              <div className="absolute top-4 left-4 flex flex-wrap gap-2">
                <span className="rounded-full bg-white/95 px-3 py-1 text-xs font-semibold text-[#1C1917]">
                  {restaurant.cuisine}
                </span>
                <span className="rounded-full bg-[#1C1917]/85 px-3 py-1 text-xs font-semibold text-white">
                  {formatPriceRange(restaurant.priceRange)}
                </span>
                {!isApproved && <StatusBadge status={restaurant.approvalStatus} />}
              </div>
            </div>

            <div className="p-6 sm:p-8">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#1C1917]">
                    {restaurant.name}
                  </h1>
                  <p className="mt-1 text-xs font-mono text-[#78716C]">/{restaurant.slug}</p>
                </div>
                <div className="rounded-xl border border-[#E6DFD3] bg-[#FAF7F2] px-3.5 py-2 text-right">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-[#78716C]">
                    Slot Capacity
                  </div>
                  <div className="font-display text-xl font-semibold text-[#1C1917]">
                    {restaurant.seatCapacity} seats
                  </div>
                </div>
              </div>

              <p className="mt-4 text-base leading-relaxed text-[#44403C]">
                {restaurant.description}
              </p>

              <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-3 pt-6 border-t border-[#F3EFE8] text-sm text-[#57534E]">
                <div className="flex items-start gap-2">
                  <MapPin className="h-4 w-4 shrink-0 text-[#B84A27] mt-0.5" />
                  <span>
                    {restaurant.address}, {restaurant.city}
                  </span>
                </div>
                {restaurant.phone && (
                  <div className="flex items-center gap-2">
                    <Phone className="h-4 w-4 shrink-0 text-[#B84A27]" />
                    <span>{restaurant.phone}</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {restaurant.galleryImages.length > 0 && (
            <div className="grid grid-cols-2 gap-4">
              {restaurant.galleryImages.map((img, idx) => (
                <div
                  key={`${img}-${idx}`}
                  className="h-44 overflow-hidden rounded-2xl border border-[#E6DFD3] bg-[#EFE9E0]"
                >
                  <img
                    src={resolveMediaUrl(img)}
                    alt={`${restaurant.name} gallery ${idx + 1}`}
                    className="h-full w-full object-cover"
                  />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right: Real-Time Booking Panel */}
        <div className="lg:col-span-5">
          <div className="sticky top-24 rounded-3xl border border-[#E6DFD3] bg-white p-6 sm:p-7 shadow-sm">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl font-semibold text-[#1C1917]">
                Reserve a Table
              </h2>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#E6F4EC] px-2.5 py-1 text-[11px] font-semibold text-[#1E5631]">
                <Sparkles className="h-3 w-3" />
                Live seats
              </span>
            </div>

            {!isApproved && (
              <div className="mt-4 rounded-xl border border-[#FDE68A] bg-[#FEF3C7] p-4 text-sm text-[#92400E]">
                This restaurant is currently <strong>{restaurant.approvalStatus}</strong> and
                cannot accept bookings until approved by an admin.
              </div>
            )}

            {confirmedBooking && (
              <div className="mt-5 rounded-2xl border border-[#B7DFC5] bg-[#E6F4EC] p-5 space-y-2">
                <div className="flex items-center gap-2 text-[#1E5631] font-semibold">
                  <CheckCircle2 className="h-5 w-5" />
                  Reservation Confirmed!
                </div>
                <p className="text-xs text-[#1E5631]">
                  Booking ID:{' '}
                  <span className="font-mono font-bold">{confirmedBooking.bookingId}</span>
                </p>
                <p className="text-sm text-[#1C1917]">
                  {confirmedBooking.guestCount} guest(s) on {confirmedBooking.date} at{' '}
                  {confirmedBooking.timeSlot}
                </p>
                <div className="pt-2 flex gap-2">
                  <Link
                    to="/bookings"
                    className="rounded-full bg-[#1E5631] px-4 py-1.5 text-xs font-semibold text-white"
                  >
                    View in My Bookings
                  </Link>
                  <button
                    type="button"
                    onClick={() => setConfirmedBooking(null)}
                    className="rounded-full border border-[#B7DFC5] bg-white px-3 py-1.5 text-xs font-semibold text-[#1E5631] cursor-pointer"
                  >
                    Book another
                  </button>
                </div>
              </div>
            )}

            <form onSubmit={handleBook} className="mt-5 space-y-5">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#78716C] mb-1.5">
                    <Calendar className="inline h-3.5 w-3.5 mr-1" />
                    Date
                  </label>
                  <input
                    type="date"
                    value={date}
                    min={new Date().toISOString().slice(0, 10)}
                    onChange={(e) => setDate(e.target.value)}
                    required
                    className="w-full rounded-xl border border-[#E6DFD3] bg-[#FAF7F2] px-3 py-2 text-sm focus:border-[#B84A27] focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#78716C] mb-1.5">
                    <Users className="inline h-3.5 w-3.5 mr-1" />
                    Guests
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={restaurant.seatCapacity}
                    value={guestCount}
                    onChange={(e) => setGuestCount(Math.max(1, Number(e.target.value) || 1))}
                    required
                    className="w-full rounded-xl border border-[#E6DFD3] bg-[#FAF7F2] px-3 py-2 text-sm focus:border-[#B84A27] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#78716C]">
                    <Clock className="inline h-3.5 w-3.5 mr-1" />
                    Available Time Slots
                  </label>
                  {slotsLoading && (
                    <span className="text-xs text-[#78716C]">Refreshing…</span>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2">
                  {slots.map((slot) => {
                    const selected = selectedSlot === slot.timeSlot;
                    return (
                      <button
                        key={slot.timeSlot}
                        type="button"
                        disabled={!slot.isAvailable || !isApproved}
                        onClick={() => setSelectedSlot(slot.timeSlot)}
                        className={`rounded-xl border px-3 py-2.5 text-left transition-all cursor-pointer disabled:cursor-not-allowed disabled:opacity-45 ${
                          selected
                            ? 'border-[#B84A27] bg-[#FDF2EE] ring-1 ring-[#B84A27]'
                            : 'border-[#E6DFD3] bg-white hover:border-[#B84A27]/60'
                        }`}
                      >
                        <div className="text-sm font-semibold text-[#1C1917]">{slot.timeSlot}</div>
                        <div
                          className={`text-[11px] font-medium ${
                            slot.isAvailable ? 'text-[#2D6A4F]' : 'text-[#991B1B]'
                          }`}
                        >
                          {slot.availableSeats > 0
                            ? `${slot.availableSeats} / ${slot.seatCapacity} seats left`
                            : 'Sold out'}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#78716C] mb-1.5">
                  Occasion
                </label>
                <select
                  value={occasion}
                  onChange={(e) => setOccasion(e.target.value as BookingOccasion)}
                  className="w-full rounded-xl border border-[#E6DFD3] bg-[#FAF7F2] px-3 py-2.5 text-sm focus:border-[#B84A27] focus:bg-white focus:outline-none"
                >
                  {OCCASIONS.map((occ) => (
                    <option key={occ.value} value={occ.value}>
                      {occ.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#78716C] mb-1.5">
                  Special Requests
                </label>
                <textarea
                  rows={2}
                  maxLength={500}
                  value={specialRequests}
                  onChange={(e) => setSpecialRequests(e.target.value)}
                  placeholder="Dietary notes, patio preference, high chair…"
                  className="w-full rounded-xl border border-[#E6DFD3] bg-[#FAF7F2] px-3 py-2 text-sm focus:border-[#B84A27] focus:bg-white focus:outline-none"
                />
              </div>

              {bookingError && (
                <div className="rounded-xl border border-[#FECACA] bg-[#FEE2E2] p-3 text-xs font-medium text-[#991B1B]">
                  {bookingError}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting || !isApproved || (!selectedSlot && Boolean(user))}
                className="w-full rounded-full bg-[#B84A27] px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-[#9E3C1D] disabled:opacity-50 transition-colors cursor-pointer"
              >
                {!user
                  ? 'Sign in to reserve'
                  : submitting
                    ? 'Confirming seats…'
                    : selectedSlot
                      ? `Confirm ${selectedSlot} for ${guestCount}`
                      : 'No slot available for party size'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
