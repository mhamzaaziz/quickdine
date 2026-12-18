import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, Calendar, Sparkles, Utensils, ShieldCheck, Clock } from 'lucide-react';
import { apiRequest } from '../api/client';
import { RestaurantCard } from '../components/RestaurantCard';
import type { Restaurant } from '../types';

export function HomePage() {
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [query, setQuery] = useState('');
  const [cuisine, setCuisine] = useState('all');
  const [city, setCity] = useState('all');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams();
        if (query.trim()) params.set('q', query.trim());
        if (cuisine !== 'all') params.set('cuisine', cuisine);
        if (city !== 'all') params.set('city', city);
        if (date) params.set('date', date);

        const data = await apiRequest<{ restaurants: Restaurant[] }>(
          `/restaurants?${params.toString()}`
        );
        if (active) {
          setRestaurants(data.restaurants);
        }
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : 'Failed to load restaurants');
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    const timer = setTimeout(load, 180);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [query, cuisine, city, date]);

  const cuisines = useMemo(
    () =>
      Array.from(
        new Set(['Italian', 'Japanese', 'Mexican', 'French', 'Mediterranean', ...restaurants.map((r) => r.cuisine)])
      ).sort(),
    [restaurants]
  );

  const cities = useMemo(
    () =>
      Array.from(
        new Set(['San Francisco', 'Austin', 'New York', ...restaurants.map((r) => r.city)])
      ).sort(),
    [restaurants]
  );

  return (
    <div className="space-y-14 pb-16">
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-[#E6DFD3] bg-gradient-to-br from-[#FAF7F2] via-[#F4ECE0] to-[#EFE2D0]">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#DFCBB5] bg-white/80 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-[#B84A27]">
              <Sparkles className="h-3.5 w-3.5" />
              Real-time seat availability
            </span>
            <h1 className="mt-4 font-display text-4xl font-semibold tracking-tight text-[#1C1917] sm:text-5xl lg:text-6xl leading-[1.08]">
              Book the right table, down to the exact seat.
            </h1>
            <p className="mt-4 text-base sm:text-lg text-[#57534E] leading-relaxed max-w-2xl">
              QuickDine connects diners with vetted independent restaurants—featuring live
              slot-level capacity, instant booking IDs, and effortless occasion planning.
            </p>
          </div>

          {/* Search & filter bar */}
          <div className="mt-8 rounded-2xl border border-[#DFD5C5] bg-white p-3 shadow-sm">
            <div className="grid grid-cols-1 gap-2.5 md:grid-cols-12">
              <div className="md:col-span-5 relative">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#78716C]" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search restaurant, cuisine, or city…"
                  className="w-full rounded-xl border border-[#EFE9E0] bg-[#FAF7F2] py-2.5 pl-10 pr-3 text-sm text-[#1C1917] placeholder:text-[#A8A29E] focus:border-[#B84A27] focus:bg-white focus:outline-none"
                />
              </div>

              <div className="md:col-span-2">
                <select
                  value={cuisine}
                  onChange={(e) => setCuisine(e.target.value)}
                  aria-label="Filter by cuisine"
                  className="w-full rounded-xl border border-[#EFE9E0] bg-[#FAF7F2] px-3 py-2.5 text-sm text-[#1C1917] focus:border-[#B84A27] focus:bg-white focus:outline-none"
                >
                  <option value="all">All cuisines</option>
                  {cuisines.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-2">
                <select
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  aria-label="Filter by city"
                  className="w-full rounded-xl border border-[#EFE9E0] bg-[#FAF7F2] px-3 py-2.5 text-sm text-[#1C1917] focus:border-[#B84A27] focus:bg-white focus:outline-none"
                >
                  <option value="all">All cities</option>
                  {cities.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-3 relative">
                <Calendar className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#78716C]" />
                <input
                  type="date"
                  value={date}
                  min={new Date().toISOString().slice(0, 10)}
                  onChange={(e) => setDate(e.target.value)}
                  aria-label="Target dining date"
                  className="w-full rounded-xl border border-[#EFE9E0] bg-[#FAF7F2] py-2.5 pl-10 pr-3 text-sm text-[#1C1917] focus:border-[#B84A27] focus:bg-white focus:outline-none"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Curated Restaurants */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-6">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#1C1917]">
              Approved Dining Rooms
            </h2>
            <p className="text-sm text-[#57534E] mt-1">
              Every listing is reviewed by our moderation team before accepting reservations.
            </p>
          </div>
          <span className="text-xs font-semibold uppercase tracking-wider text-[#78716C]">
            {loading ? 'Updating…' : `${restaurants.length} venue${restaurants.length === 1 ? '' : 's'}`}
          </span>
        </div>

        {error && (
          <div className="rounded-xl border border-[#FECACA] bg-[#FEE2E2] p-4 text-sm text-[#991B1B]">
            {error}
          </div>
        )}

        {loading ? (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-84 animate-pulse rounded-2xl border border-[#E6DFD3] bg-white/70"
              />
            ))}
          </div>
        ) : restaurants.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#D6CFC3] bg-white p-12 text-center">
            <Utensils className="mx-auto h-8 w-8 text-[#A8A29E]" />
            <h3 className="mt-3 font-display text-xl font-semibold text-[#1C1917]">
              No matching restaurants found
            </h3>
            <p className="mt-1 text-sm text-[#57534E]">
              Try clearing your search filters or checking another city.
            </p>
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setCuisine('all');
                setCity('all');
              }}
              className="mt-4 rounded-full bg-[#1C1917] px-4 py-2 text-xs font-semibold text-white cursor-pointer"
            >
              Reset filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {restaurants.map((restaurant) => (
              <RestaurantCard key={restaurant._id} restaurant={restaurant} />
            ))}
          </div>
        )}
      </section>

      {/* Platform Highlights */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="rounded-3xl border border-[#E6DFD3] bg-[#1C1917] p-8 sm:p-10 text-[#FAF7F2]">
          <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
            <div>
              <Clock className="h-6 w-6 text-[#E07A5F]" />
              <h3 className="mt-3 font-display text-xl font-semibold">Zero Overbooking</h3>
              <p className="mt-1.5 text-sm text-[#D6CFC3] leading-relaxed">
                Atomic seat-ledger checks calculate exact remaining seats per time slot in real time.
              </p>
            </div>
            <div>
              <ShieldCheck className="h-6 w-6 text-[#E07A5F]" />
              <h3 className="mt-3 font-display text-xl font-semibold">Vetted Venues Only</h3>
              <p className="mt-1.5 text-sm text-[#D6CFC3] leading-relaxed">
                Unapproved and pending venues are strictly blocked from accepting customer bookings.
              </p>
            </div>
            <div className="flex flex-col justify-between">
              <div>
                <Utensils className="h-6 w-6 text-[#E07A5F]" />
                <h3 className="mt-3 font-display text-xl font-semibold">Run a Restaurant?</h3>
                <p className="mt-1.5 text-sm text-[#D6CFC3] leading-relaxed">
                  Launch your QuickDine owner studio with Cloudinary media uploads and live cover
                  management.
                </p>
              </div>
              <div className="mt-4">
                <Link
                  to="/register"
                  className="inline-flex rounded-full bg-[#B84A27] px-5 py-2 text-xs font-semibold text-white hover:bg-[#9E3C1D] transition-colors"
                >
                  Create owner account →
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
