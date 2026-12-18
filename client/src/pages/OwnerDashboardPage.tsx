import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  Plus,
  Edit3,
  CheckCircle,
  XCircle,
  Store,
  Users,
  Calendar,
  ExternalLink,
} from 'lucide-react';
import { apiRequest, resolveMediaUrl } from '../api/client';
import { ImageUploader } from '../components/ImageUploader';
import { StatusBadge } from '../components/StatusBadge';
import type { Booking, BookingStatus, PriceRange, Restaurant, User } from '../types';

interface RestaurantFormState {
  id?: string;
  name: string;
  cuisine: string;
  city: string;
  address: string;
  phone: string;
  priceRange: PriceRange;
  seatCapacity: number;
  timeSlotsText: string;
  coverImage: string;
  description: string;
}

const EMPTY_FORM: RestaurantFormState = {
  name: '',
  cuisine: 'Italian',
  city: 'San Francisco',
  address: '',
  phone: '',
  priceRange: '$$',
  seatCapacity: 24,
  timeSlotsText: '12:00, 17:30, 19:00, 20:30, 22:00',
  coverImage: '',
  description: '',
};

export function OwnerDashboardPage() {
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [selectedId, setSelectedId] = useState<string>('');
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [statusFilter, setStatusFilter] = useState<'all' | BookingStatus>('all');

  const [loading, setLoading] = useState(true);
  const [bookingsLoading, setBookingsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<RestaurantFormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const loadRestaurants = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiRequest<{ restaurants: Restaurant[] }>('/restaurants/owner/mine');
      setRestaurants(data.restaurants);
      setSelectedId((prev) => {
        if (prev && data.restaurants.some((r) => r._id === prev)) return prev;
        return data.restaurants[0]?._id ?? '';
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load restaurants.');
    } finally {
      setLoading(false);
    }
  }, []);

  const loadBookings = useCallback(async () => {
    if (!selectedId) {
      setBookings([]);
      return;
    }
    setBookingsLoading(true);
    try {
      const qs = statusFilter === 'all' ? '' : `?status=${statusFilter}`;
      const data = await apiRequest<{ bookings: Booking[] }>(
        `/bookings/restaurant/${selectedId}${qs}`
      );
      setBookings(data.bookings);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load restaurant bookings.');
    } finally {
      setBookingsLoading(false);
    }
  }, [selectedId, statusFilter]);

  useEffect(() => {
    void loadRestaurants();
  }, [loadRestaurants]);

  useEffect(() => {
    void loadBookings();
  }, [loadBookings]);

  const openCreateForm = () => {
    setForm(EMPTY_FORM);
    setShowForm(true);
  };

  const openEditForm = (r: Restaurant) => {
    setForm({
      id: r._id,
      name: r.name,
      cuisine: r.cuisine,
      city: r.city,
      address: r.address,
      phone: r.phone ?? '',
      priceRange: r.priceRange,
      seatCapacity: r.seatCapacity,
      timeSlotsText: r.timeSlots.join(', '),
      coverImage: r.coverImage,
      description: r.description,
    });
    setShowForm(true);
  };

  const handleSaveRestaurant = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);

    const parsedSlots = form.timeSlotsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const payload = {
      name: form.name,
      cuisine: form.cuisine,
      city: form.city,
      address: form.address,
      phone: form.phone || undefined,
      priceRange: form.priceRange,
      seatCapacity: Number(form.seatCapacity),
      timeSlots: parsedSlots,
      coverImage: form.coverImage || undefined,
      description: form.description,
    };

    try {
      if (form.id) {
        await apiRequest(`/restaurants/${form.id}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        });
      } else {
        const created = await apiRequest<{ restaurant: Restaurant }>('/restaurants', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        setSelectedId(created.restaurant._id);
      }
      setShowForm(false);
      await loadRestaurants();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save restaurant.');
    } finally {
      setSaving(false);
    }
  };

  const handleBookingStatus = async (bookingId: string, status: 'completed' | 'cancelled') => {
    setError(null);
    try {
      await apiRequest(`/bookings/${bookingId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      await Promise.all([loadBookings(), loadRestaurants()]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update booking status.');
    }
  };

  const totalConfirmedGuests = restaurants.reduce(
    (sum, r) => sum + (r.metrics?.confirmedGuests ?? 0),
    0
  );
  const approvedCount = restaurants.filter((r) => r.approvalStatus === 'approved').length;
  const pendingCount = restaurants.filter((r) => r.approvalStatus === 'pending').length;
  const selectedRestaurant = restaurants.find((r) => r._id === selectedId);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold text-[#1C1917]">
            Restaurant Owner Studio
          </h1>
          <p className="mt-1 text-sm text-[#57534E]">
            Publish dining rooms, upload photos via Multer/Cloudinary, and manage reservations.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateForm}
          className="inline-flex items-center gap-2 rounded-full bg-[#B84A27] px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[#9E3C1D] transition-colors cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          Add Restaurant
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-[#E6DFD3] bg-white p-5">
          <div className="text-xs font-semibold uppercase tracking-wider text-[#78716C]">
            Your Venues
          </div>
          <div className="mt-2 font-display text-3xl font-semibold">{restaurants.length}</div>
        </div>
        <div className="rounded-2xl border border-[#E6DFD3] bg-white p-5">
          <div className="text-xs font-semibold uppercase tracking-wider text-[#78716C]">
            Approved & Live
          </div>
          <div className="mt-2 font-display text-3xl font-semibold text-[#1E5631]">
            {approvedCount}
          </div>
        </div>
        <div className="rounded-2xl border border-[#E6DFD3] bg-white p-5">
          <div className="text-xs font-semibold uppercase tracking-wider text-[#78716C]">
            Pending Review
          </div>
          <div className="mt-2 font-display text-3xl font-semibold text-[#92400E]">
            {pendingCount}
          </div>
        </div>
        <div className="rounded-2xl border border-[#E6DFD3] bg-white p-5">
          <div className="text-xs font-semibold uppercase tracking-wider text-[#78716C]">
            Active Covers
          </div>
          <div className="mt-2 font-display text-3xl font-semibold text-[#B84A27]">
            {totalConfirmedGuests}
          </div>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-[#FECACA] bg-[#FEE2E2] p-3.5 text-sm text-[#991B1B]">
          {error}
        </div>
      )}

      {/* Create/Edit Drawer Form */}
      {showForm && (
        <form
          onSubmit={handleSaveRestaurant}
          className="rounded-3xl border border-[#DFD5C5] bg-white p-6 sm:p-8 shadow-sm space-y-5"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl font-semibold">
              {form.id ? 'Edit Restaurant' : 'Submit New Restaurant'}
            </h2>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="text-sm font-medium text-[#78716C] hover:text-[#1C1917] cursor-pointer"
            >
              Close
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#78716C] mb-1">
                Restaurant Name
              </label>
              <input
                type="text"
                required
                minLength={2}
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full rounded-xl border border-[#E6DFD3] bg-[#FAF7F2] px-3.5 py-2 text-sm focus:border-[#B84A27] focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#78716C] mb-1">
                Cuisine
              </label>
              <input
                type="text"
                required
                value={form.cuisine}
                onChange={(e) => setForm({ ...form, cuisine: e.target.value })}
                className="w-full rounded-xl border border-[#E6DFD3] bg-[#FAF7F2] px-3.5 py-2 text-sm focus:border-[#B84A27] focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#78716C] mb-1">
                City
              </label>
              <input
                type="text"
                required
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
                className="w-full rounded-xl border border-[#E6DFD3] bg-[#FAF7F2] px-3.5 py-2 text-sm focus:border-[#B84A27] focus:bg-white focus:outline-none"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#78716C] mb-1">
                Street Address
              </label>
              <input
                type="text"
                required
                minLength={5}
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                className="w-full rounded-xl border border-[#E6DFD3] bg-[#FAF7F2] px-3.5 py-2 text-sm focus:border-[#B84A27] focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#78716C] mb-1">
                Phone
              </label>
              <input
                type="text"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="+1-415-555-0190"
                className="w-full rounded-xl border border-[#E6DFD3] bg-[#FAF7F2] px-3.5 py-2 text-sm focus:border-[#B84A27] focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#78716C] mb-1">
                Price Range
              </label>
              <select
                value={form.priceRange}
                onChange={(e) => setForm({ ...form, priceRange: e.target.value as PriceRange })}
                className="w-full rounded-xl border border-[#E6DFD3] bg-[#FAF7F2] px-3.5 py-2 text-sm focus:border-[#B84A27] focus:bg-white focus:outline-none"
              >
                <option value="$">$18 / guest (Casual)</option>
                <option value="$$">$35 / guest (Moderate)</option>
                <option value="$$$">$65 / guest (Upscale)</option>
                <option value="$$$$">$115 / guest (Fine Dining)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#78716C] mb-1">
                Seat Capacity / Slot
              </label>
              <input
                type="number"
                required
                min={1}
                max={1000}
                value={form.seatCapacity}
                onChange={(e) => setForm({ ...form, seatCapacity: Number(e.target.value) })}
                className="w-full rounded-xl border border-[#E6DFD3] bg-[#FAF7F2] px-3.5 py-2 text-sm focus:border-[#B84A27] focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#78716C] mb-1">
                Time Slots (24h HH:mm)
              </label>
              <input
                type="text"
                required
                value={form.timeSlotsText}
                onChange={(e) => setForm({ ...form, timeSlotsText: e.target.value })}
                placeholder="17:30, 19:00, 20:30"
                className="w-full rounded-xl border border-[#E6DFD3] bg-[#FAF7F2] px-3.5 py-2 text-sm focus:border-[#B84A27] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <ImageUploader
            value={form.coverImage}
            onChange={(url) => setForm({ ...form, coverImage: url })}
          />

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#78716C] mb-1">
              Description
            </label>
            <textarea
              rows={3}
              required
              minLength={10}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full rounded-xl border border-[#E6DFD3] bg-[#FAF7F2] px-3.5 py-2 text-sm focus:border-[#B84A27] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="rounded-full border border-[#E6DFD3] px-5 py-2 text-sm font-medium text-[#57534E] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-full bg-[#B84A27] px-6 py-2 text-sm font-semibold text-white hover:bg-[#9E3C1D] disabled:opacity-50 cursor-pointer"
            >
              {saving ? 'Saving…' : form.id ? 'Save changes' : 'Submit for approval'}
            </button>
          </div>
        </form>
      )}

      {/* Owner Venues & Reservation Management */}
      {loading ? (
        <div className="h-48 animate-pulse rounded-2xl bg-[#EFE9E0]" />
      ) : restaurants.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#D6CFC3] bg-white p-12 text-center">
          <Store className="mx-auto h-9 w-9 text-[#A8A29E]" />
          <h2 className="mt-3 font-display text-xl font-semibold">No restaurants listed yet</h2>
          <p className="mt-1 text-sm text-[#57534E]">
            Add your first dining room to submit it for admin approval.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Venues list */}
          <div className="lg:col-span-5 space-y-3">
            <h2 className="font-display text-xl font-semibold">Your Dining Rooms</h2>
            {restaurants.map((r) => {
              const isSelected = r._id === selectedId;
              return (
                <div
                  key={r._id}
                  onClick={() => setSelectedId(r._id)}
                  className={`rounded-2xl border p-4 transition-all cursor-pointer ${
                    isSelected
                      ? 'border-[#B84A27] bg-white shadow-sm ring-1 ring-[#B84A27]/30'
                      : 'border-[#E6DFD3] bg-white hover:border-[#D6CFC3]'
                  }`}
                >
                  <div className="flex gap-3.5">
                    <img
                      src={resolveMediaUrl(r.coverImage)}
                      alt={r.name}
                      className="h-20 w-24 shrink-0 rounded-xl object-cover bg-[#EFE9E0]"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="font-display text-lg font-semibold truncate">{r.name}</h3>
                        <StatusBadge status={r.approvalStatus} />
                      </div>
                      <p className="text-xs text-[#78716C] truncate">
                        {r.cuisine} · {r.city} · {r.seatCapacity} seats
                      </p>
                      <p className="mt-1 text-xs text-[#57534E]">
                        {r.metrics?.confirmedBookings ?? 0} confirmed ·{' '}
                        {r.metrics?.completedBookings ?? 0} completed
                      </p>
                      <div className="mt-2 flex items-center gap-3">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            openEditForm(r);
                          }}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#B84A27] hover:underline cursor-pointer"
                        >
                          <Edit3 className="h-3 w-3" />
                          Edit
                        </button>
                        <Link
                          to={`/restaurants/${r.slug}`}
                          onClick={(e) => e.stopPropagation()}
                          className="inline-flex items-center gap-1 text-xs font-medium text-[#57534E] hover:text-[#1C1917]"
                        >
                          <ExternalLink className="h-3 w-3" />
                          Preview
                        </Link>
                      </div>
                    </div>
                  </div>

                  {r.approvalStatus === 'rejected' && r.rejectionReason && (
                    <div className="mt-3 rounded-lg bg-[#FEE2E2] px-3 py-2 text-xs text-[#991B1B]">
                      <strong>Rejection note:</strong> {r.rejectionReason}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Reservations panel */}
          <div className="lg:col-span-7 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-xl font-semibold">
                  Reservations {selectedRestaurant ? `— ${selectedRestaurant.name}` : ''}
                </h2>
              </div>
              <div className="flex gap-1 rounded-full border border-[#E6DFD3] bg-white p-1">
                {(['all', 'confirmed', 'completed', 'cancelled'] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setStatusFilter(tab)}
                    className={`rounded-full px-3 py-1 text-xs font-semibold capitalize cursor-pointer ${
                      statusFilter === tab ? 'bg-[#1C1917] text-white' : 'text-[#57534E]'
                    }`}
                  >
                    {tab}
                  </button>
                ))}
              </div>
            </div>

            {bookingsLoading ? (
              <div className="h-44 animate-pulse rounded-2xl bg-[#EFE9E0]" />
            ) : bookings.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#D6CFC3] bg-white p-10 text-center text-sm text-[#57534E]">
                No bookings match this filter for the selected restaurant.
              </div>
            ) : (
              <div className="space-y-3">
                {bookings.map((b) => {
                  const diner = typeof b.user === 'object' ? (b.user as User) : null;
                  return (
                    <div
                      key={b._id}
                      className="rounded-2xl border border-[#E6DFD3] bg-white p-4 space-y-2.5"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-[#1C1917]">
                              {diner?.name ?? 'Guest'}
                            </span>
                            <StatusBadge status={b.status} />
                          </div>
                          <p className="text-xs text-[#78716C]">
                            {diner?.email} {diner?.phone ? `· ${diner.phone}` : ''} ·{' '}
                            <span className="font-mono">{b.bookingId}</span>
                          </p>
                        </div>

                        {b.status === 'confirmed' && (
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleBookingStatus(b._id, 'completed')}
                              className="inline-flex items-center gap-1 rounded-full bg-[#E6F4EC] px-3 py-1 text-xs font-semibold text-[#1E5631] hover:bg-[#D1EBD9] cursor-pointer"
                            >
                              <CheckCircle className="h-3.5 w-3.5" />
                              Complete
                            </button>
                            <button
                              type="button"
                              onClick={() => handleBookingStatus(b._id, 'cancelled')}
                              className="inline-flex items-center gap-1 rounded-full bg-[#FEE2E2] px-3 py-1 text-xs font-semibold text-[#991B1B] hover:bg-[#FECACA] cursor-pointer"
                            >
                              <XCircle className="h-3.5 w-3.5" />
                              Cancel
                            </button>
                          </div>
                        )}
                      </div>

                      <div className="flex flex-wrap gap-4 text-xs font-medium text-[#44403C]">
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="h-3.5 w-3.5 text-[#B84A27]" />
                          {b.date} at {b.timeSlot}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Users className="h-3.5 w-3.5 text-[#B84A27]" />
                          {b.guestCount} guests
                        </span>
                        {b.occasion !== 'none' && (
                          <span className="capitalize text-[#B84A27]">
                            Occasion: {b.occasion.replace('_', ' ')}
                          </span>
                        )}
                      </div>

                      {b.specialRequests && (
                        <p className="rounded-lg bg-[#FAF7F2] px-3 py-1.5 text-xs text-[#57534E]">
                          Request: “{b.specialRequests}”
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
