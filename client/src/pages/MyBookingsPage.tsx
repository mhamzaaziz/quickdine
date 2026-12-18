import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, Clock, Users, MapPin, Sparkles, XCircle } from 'lucide-react';
import { apiRequest, resolveMediaUrl } from '../api/client';
import { StatusBadge } from '../components/StatusBadge';
import type { Booking, BookingStatus, Restaurant } from '../types';

type FilterTab = 'all' | BookingStatus;

export function MyBookingsPage() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<FilterTab>('all');
  const [actionId, setActionId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadBookings = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const qs = filter === 'all' ? '' : `?status=${filter}`;
      const data = await apiRequest<{ bookings: Booking[] }>(`/bookings/my${qs}`);
      setBookings(data.bookings);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load bookings.');
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    void loadBookings();
  }, [loadBookings]);

  const handleCancel = async (id: string) => {
    setActionId(id);
    setError(null);
    try {
      await apiRequest(`/bookings/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: 'cancelled' }),
      });
      await loadBookings();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to cancel booking.');
    } finally {
      setActionId(null);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold text-[#1C1917]">
            My Reservations & History
          </h1>
          <p className="mt-1 text-sm text-[#57534E]">
            Track upcoming confirmed tables, review past visits, or cancel reservations.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5 rounded-full border border-[#E6DFD3] bg-white p-1">
          {(['all', 'confirmed', 'completed', 'cancelled'] as FilterTab[]).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold capitalize transition-colors cursor-pointer ${
                filter === tab
                  ? 'bg-[#1C1917] text-white'
                  : 'text-[#57534E] hover:text-[#1C1917]'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-[#FECACA] bg-[#FEE2E2] p-3.5 text-sm text-[#991B1B]">
          {error}
        </div>
      )}

      {loading ? (
        <div className="space-y-4">
          {[1, 2].map((n) => (
            <div key={n} className="h-32 animate-pulse rounded-2xl bg-[#EFE9E0]" />
          ))}
        </div>
      ) : bookings.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#D6CFC3] bg-white p-12 text-center">
          <Calendar className="mx-auto h-8 w-8 text-[#A8A29E]" />
          <h2 className="mt-3 font-display text-xl font-semibold">No reservations here yet</h2>
          <p className="mt-1 text-sm text-[#57534E]">
            Explore approved restaurants and lock in your next dining experience.
          </p>
          <Link
            to="/"
            className="mt-4 inline-flex rounded-full bg-[#B84A27] px-5 py-2 text-xs font-semibold text-white"
          >
            Discover restaurants
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {bookings.map((booking) => {
            const restaurant =
              typeof booking.restaurant === 'object' ? (booking.restaurant as Restaurant) : null;

            return (
              <div
                key={booking._id}
                className="flex flex-col sm:flex-row gap-4 rounded-2xl border border-[#E6DFD3] bg-white p-5 shadow-xs"
              >
                {restaurant && (
                  <Link
                    to={`/restaurants/${restaurant.slug}`}
                    className="h-28 w-full sm:w-36 shrink-0 overflow-hidden rounded-xl bg-[#EFE9E0]"
                  >
                    <img
                      src={resolveMediaUrl(restaurant.coverImage)}
                      alt={restaurant.name}
                      className="h-full w-full object-cover"
                    />
                  </Link>
                )}

                <div className="flex-1 space-y-2">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <Link
                          to={restaurant ? `/restaurants/${restaurant.slug}` : '#'}
                          className="font-display text-xl font-semibold text-[#1C1917] hover:text-[#B84A27]"
                        >
                          {restaurant?.name ?? 'Restaurant'}
                        </Link>
                        <StatusBadge status={booking.status} />
                      </div>
                      <p className="text-xs font-mono text-[#78716C] mt-0.5">
                        ID: {booking.bookingId}
                      </p>
                    </div>

                    {booking.status === 'confirmed' && (
                      <button
                        type="button"
                        disabled={actionId === booking._id}
                        onClick={() => handleCancel(booking._id)}
                        className="inline-flex items-center gap-1 rounded-full border border-[#FECACA] bg-[#FEF2F2] px-3 py-1.5 text-xs font-semibold text-[#991B1B] hover:bg-[#FEE2E2] disabled:opacity-50 cursor-pointer"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        {actionId === booking._id ? 'Cancelling…' : 'Cancel booking'}
                      </button>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-[#44403C]">
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="h-4 w-4 text-[#B84A27]" />
                      {booking.date}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Clock className="h-4 w-4 text-[#B84A27]" />
                      {booking.timeSlot}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Users className="h-4 w-4 text-[#B84A27]" />
                      {booking.guestCount} guest{booking.guestCount === 1 ? '' : 's'}
                    </span>
                    {restaurant && (
                      <span className="inline-flex items-center gap-1.5 text-[#78716C]">
                        <MapPin className="h-4 w-4" />
                        {restaurant.city}
                      </span>
                    )}
                  </div>

                  {(booking.occasion !== 'none' || booking.specialRequests) && (
                    <div className="rounded-xl bg-[#FAF7F2] px-3.5 py-2 text-xs text-[#57534E] flex flex-wrap items-center gap-x-3 gap-y-1">
                      {booking.occasion !== 'none' && (
                        <span className="inline-flex items-center gap-1 font-semibold text-[#B84A27] capitalize">
                          <Sparkles className="h-3 w-3" />
                          {booking.occasion.replace('_', ' ')}
                        </span>
                      )}
                      {booking.specialRequests && <span>“{booking.specialRequests}”</span>}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
