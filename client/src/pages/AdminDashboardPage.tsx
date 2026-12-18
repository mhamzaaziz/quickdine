import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, XCircle, ShieldCheck, Users, Store, CalendarCheck } from 'lucide-react';
import { apiRequest, resolveMediaUrl } from '../api/client';
import { StatusBadge } from '../components/StatusBadge';
import type { AdminStats, ApprovalStatus, Booking, Restaurant, User } from '../types';

type AdminTab = 'moderation' | 'bookings' | 'users';

export function AdminDashboardPage() {
  const [tab, setTab] = useState<AdminTab>('moderation');
  const [statusFilter, setStatusFilter] = useState<'all' | ApprovalStatus>('all');
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [rejectionNotes, setRejectionNotes] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const restQuery = statusFilter === 'all' ? '' : `?status=${statusFilter}`;
      const [statsRes, restRes, bookRes, usersRes] = await Promise.all([
        apiRequest<{ stats: AdminStats }>('/admin/stats'),
        apiRequest<{ restaurants: Restaurant[] }>(`/admin/restaurants${restQuery}`),
        apiRequest<{ bookings: Booking[] }>('/admin/bookings'),
        apiRequest<{ users: User[] }>('/admin/users'),
      ]);
      setStats(statsRes.stats);
      setRestaurants(restRes.restaurants);
      setBookings(bookRes.bookings);
      setUsers(usersRes.users);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load admin console.');
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleReview = async (
    restaurantId: string,
    approvalStatus: 'approved' | 'rejected'
  ) => {
    setError(null);
    try {
      await apiRequest(`/admin/restaurants/${restaurantId}/review`, {
        method: 'PATCH',
        body: JSON.stringify({
          approvalStatus,
          rejectionReason:
            approvalStatus === 'rejected' ? rejectionNotes[restaurantId] : undefined,
        }),
      });
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update restaurant approval.');
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#B84A27]">
            <ShieldCheck className="h-4 w-4" />
            Platform Governance
          </span>
          <h1 className="mt-1 font-display text-3xl font-semibold text-[#1C1917]">
            Admin Moderation Console
          </h1>
        </div>

        <div className="flex gap-1.5 rounded-full border border-[#E6DFD3] bg-white p-1">
          {(
            [
              { id: 'moderation', label: 'Restaurants', icon: Store },
              { id: 'bookings', label: 'Bookings', icon: CalendarCheck },
              { id: 'users', label: 'Users', icon: Users },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  tab === item.id ? 'bg-[#1C1917] text-white' : 'text-[#57534E]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Stats */}
      {stats && (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <div className="rounded-2xl border border-[#E6DFD3] bg-white p-5">
            <div className="text-xs font-semibold uppercase tracking-wider text-[#78716C]">
              Pending Approvals
            </div>
            <div className="mt-2 font-display text-3xl font-semibold text-[#92400E]">
              {stats.restaurants.pending}
            </div>
          </div>
          <div className="rounded-2xl border border-[#E6DFD3] bg-white p-5">
            <div className="text-xs font-semibold uppercase tracking-wider text-[#78716C]">
              Approved Venues
            </div>
            <div className="mt-2 font-display text-3xl font-semibold text-[#1E5631]">
              {stats.restaurants.approved}
            </div>
          </div>
          <div className="rounded-2xl border border-[#E6DFD3] bg-white p-5">
            <div className="text-xs font-semibold uppercase tracking-wider text-[#78716C]">
              Total Covers Booked
            </div>
            <div className="mt-2 font-display text-3xl font-semibold text-[#B84A27]">
              {stats.bookings.totalCovers}
            </div>
          </div>
          <div className="rounded-2xl border border-[#E6DFD3] bg-white p-5">
            <div className="text-xs font-semibold uppercase tracking-wider text-[#78716C]">
              Registered Accounts
            </div>
            <div className="mt-2 font-display text-3xl font-semibold">{stats.users.total}</div>
          </div>
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-[#FECACA] bg-[#FEE2E2] p-3.5 text-sm text-[#991B1B]">
          {error}
        </div>
      )}

      {loading ? (
        <div className="h-56 animate-pulse rounded-2xl bg-[#EFE9E0]" />
      ) : tab === 'moderation' ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-xl font-semibold">Restaurant Queue</h2>
            <div className="flex gap-1 rounded-full border border-[#E6DFD3] bg-white p-1">
              {(['all', 'pending', 'approved', 'rejected'] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setStatusFilter(s)}
                  className={`rounded-full px-3 py-1 text-xs font-semibold capitalize cursor-pointer ${
                    statusFilter === s ? 'bg-[#1C1917] text-white' : 'text-[#57534E]'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            {restaurants.map((r) => {
              const owner = typeof r.owner === 'object' ? (r.owner as User) : null;
              return (
                <div
                  key={r._id}
                  className="flex flex-col md:flex-row gap-4 rounded-2xl border border-[#E6DFD3] bg-white p-5"
                >
                  <img
                    src={resolveMediaUrl(r.coverImage)}
                    alt={r.name}
                    className="h-28 w-full md:w-40 shrink-0 rounded-xl object-cover bg-[#EFE9E0]"
                  />

                  <div className="flex-1 space-y-2">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="font-display text-xl font-semibold">{r.name}</h3>
                          <StatusBadge status={r.approvalStatus} />
                        </div>
                        <p className="text-xs text-[#78716C] mt-0.5">
                          <span className="font-mono">/{r.slug}</span> · {r.cuisine} · {r.city} ·{' '}
                          {r.seatCapacity} seats/slot · Owner: {owner?.name ?? 'Unknown'} (
                          {owner?.email})
                        </p>
                      </div>
                    </div>

                    <p className="text-sm text-[#44403C]">{r.description}</p>

                    {r.rejectionReason && r.approvalStatus === 'rejected' && (
                      <p className="text-xs text-[#991B1B]">
                        <strong>Rejection reason:</strong> {r.rejectionReason}
                      </p>
                    )}

                    <div className="pt-2 flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleReview(r._id, 'approved')}
                        className="inline-flex items-center gap-1.5 rounded-full bg-[#2D6A4F] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#1E5631] cursor-pointer"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Approve
                      </button>

                      <input
                        type="text"
                        placeholder="Optional rejection note…"
                        value={rejectionNotes[r._id] ?? ''}
                        onChange={(e) =>
                          setRejectionNotes((prev) => ({ ...prev, [r._id]: e.target.value }))
                        }
                        className="rounded-full border border-[#E6DFD3] bg-[#FAF7F2] px-3.5 py-1.5 text-xs focus:border-[#B84A27] focus:outline-none"
                      />

                      <button
                        type="button"
                        onClick={() => handleReview(r._id, 'rejected')}
                        className="inline-flex items-center gap-1.5 rounded-full border border-[#FECACA] bg-[#FEE2E2] px-4 py-1.5 text-xs font-semibold text-[#991B1B] hover:bg-[#FECACA] cursor-pointer"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        Reject
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : tab === 'bookings' ? (
        <div className="overflow-x-auto rounded-2xl border border-[#E6DFD3] bg-white">
          <table className="min-w-full divide-y divide-[#F3EFE8] text-sm">
            <thead className="bg-[#FAF7F2] text-left text-xs font-semibold uppercase tracking-wider text-[#78716C]">
              <tr>
                <th className="px-4 py-3">Booking ID</th>
                <th className="px-4 py-3">Restaurant</th>
                <th className="px-4 py-3">Diner</th>
                <th className="px-4 py-3">Date & Slot</th>
                <th className="px-4 py-3">Guests</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F3EFE8]">
              {bookings.map((b) => {
                const rest = typeof b.restaurant === 'object' ? (b.restaurant as Restaurant) : null;
                const diner = typeof b.user === 'object' ? (b.user as User) : null;
                return (
                  <tr key={b._id}>
                    <td className="px-4 py-3 font-mono text-xs">{b.bookingId}</td>
                    <td className="px-4 py-3 font-medium">{rest?.name ?? '—'}</td>
                    <td className="px-4 py-3 text-xs text-[#57534E]">
                      {diner?.name} ({diner?.email})
                    </td>
                    <td className="px-4 py-3 text-xs">
                      {b.date} · {b.timeSlot}
                    </td>
                    <td className="px-4 py-3">{b.guestCount}</td>
                    <td className="px-4 py-3">
                      <StatusBadge status={b.status} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-[#E6DFD3] bg-white">
          <table className="min-w-full divide-y divide-[#F3EFE8] text-sm">
            <thead className="bg-[#FAF7F2] text-left text-xs font-semibold uppercase tracking-wider text-[#78716C]">
              <tr>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Phone</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F3EFE8]">
              {users.map((u) => (
                <tr key={u._id ?? u.id}>
                  <td className="px-4 py-3 font-medium">{u.name}</td>
                  <td className="px-4 py-3 text-[#57534E]">{u.email}</td>
                  <td className="px-4 py-3">
                    <span className="rounded-full bg-[#EFE9E0] px-2.5 py-0.5 text-xs font-semibold uppercase text-[#B84A27]">
                      {u.role}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs text-[#78716C]">{u.phone ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
