import type { ApprovalStatus, BookingStatus } from '../types';

const STATUS_STYLES: Record<ApprovalStatus | BookingStatus, string> = {
  approved: 'bg-[#E6F4EC] text-[#1E5631] border-[#B7DFC5]',
  confirmed: 'bg-[#E6F4EC] text-[#1E5631] border-[#B7DFC5]',
  pending: 'bg-[#FEF3C7] text-[#92400E] border-[#FDE68A]',
  completed: 'bg-[#EFE9E0] text-[#44403C] border-[#D6CFC3]',
  rejected: 'bg-[#FEE2E2] text-[#991B1B] border-[#FECACA]',
  cancelled: 'bg-[#FEE2E2] text-[#991B1B] border-[#FECACA]',
};

export function StatusBadge({ status }: { status: ApprovalStatus | BookingStatus }) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${STATUS_STYLES[status]}`}
    >
      {status}
    </span>
  );
}
