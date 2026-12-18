import crypto from 'node:crypto';

export function generateBookingId(dateStr?: string): string {
  const compactDate = (dateStr ?? new Date().toISOString().slice(0, 10)).replace(/-/g, '');
  const randomCode = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `QD-${compactDate}-${randomCode}`;
}
