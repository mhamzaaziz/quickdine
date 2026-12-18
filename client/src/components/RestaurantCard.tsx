import { Link } from 'react-router-dom';
import { MapPin, Users, Clock, ArrowUpRight } from 'lucide-react';
import { resolveMediaUrl } from '../api/client';
import { formatPriceRange } from '../utils/formatPrice';
import type { Restaurant } from '../types';

export function RestaurantCard({ restaurant }: { restaurant: Restaurant }) {
  const openSlots = restaurant.todaySummary?.openSlotsCount ?? restaurant.timeSlots.length;
  const remainingSeats = restaurant.todaySummary?.totalRemainingSeats;

  return (
    <Link
      to={`/restaurants/${restaurant.slug}`}
      className="group flex flex-col overflow-hidden rounded-2xl border border-[#E6DFD3] bg-white shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
    >
      <div className="relative h-52 overflow-hidden bg-[#EFE9E0]">
        <img
          src={resolveMediaUrl(restaurant.coverImage)}
          alt={restaurant.name}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/10 to-transparent" />
        <div className="absolute top-3 left-3 flex items-center gap-1.5">
          <span className="rounded-full bg-white/95 px-2.5 py-1 text-xs font-semibold text-[#1C1917] shadow-xs">
            {restaurant.cuisine}
          </span>
          <span className="rounded-full bg-[#1C1917]/80 px-2.5 py-1 text-xs font-semibold text-white">
            {formatPriceRange(restaurant.priceRange)}
          </span>
        </div>
        <div className="absolute bottom-3 left-3 right-3 flex items-end justify-between text-white">
          <div className="flex items-center gap-1 text-xs font-medium text-white/90">
            <MapPin className="h-3.5 w-3.5 shrink-0" />
            <span>{restaurant.city}</span>
          </div>
          {remainingSeats !== undefined && (
            <span className="rounded-full bg-[#2D6A4F]/95 px-2.5 py-0.5 text-[11px] font-semibold">
              {remainingSeats > 0 ? `${openSlots} slots open` : 'Waitlist / Full'}
            </span>
          )}
        </div>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-display text-xl font-semibold text-[#1C1917] group-hover:text-[#B84A27] transition-colors">
            {restaurant.name}
          </h3>
          <ArrowUpRight className="h-4 w-4 shrink-0 text-[#A8A29E] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#B84A27]" />
        </div>

        <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-[#57534E]">
          {restaurant.description}
        </p>

        <div className="mt-auto pt-4 border-t border-[#F3EFE8] flex items-center justify-between text-xs text-[#78716C]">
          <span className="inline-flex items-center gap-1">
            <Users className="h-3.5 w-3.5 text-[#B84A27]" />
            {restaurant.seatCapacity} seats / slot
          </span>
          <span className="inline-flex items-center gap-1">
            <Clock className="h-3.5 w-3.5 text-[#B84A27]" />
            {restaurant.timeSlots.slice(0, 3).join(' · ')}
            {restaurant.timeSlots.length > 3 ? '…' : ''}
          </span>
        </div>
      </div>
    </Link>
  );
}
