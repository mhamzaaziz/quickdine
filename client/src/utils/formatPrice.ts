import type { PriceRange } from '../types';

const PRICE_TIER_LABELS: Record<PriceRange, string> = {
  $: '$18 / guest',
  $$: '$35 / guest',
  $$$: '$65 / guest',
  $$$$: '$115 / guest',
};

export function formatPriceRange(priceRange: PriceRange | string): string {
  return PRICE_TIER_LABELS[priceRange as PriceRange] ?? priceRange;
}
