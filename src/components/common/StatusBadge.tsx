import { STATUS_BADGE_STYLES } from '@/lib/constants';
import { cn } from '@/lib/utils';
import type { ComplaintStatus } from '@/types';

interface StatusBadgeProps {
  status: ComplaintStatus;
  className?: string;
}

export function StatusBadge({ status, className }: StatusBadgeProps) {
  const style = STATUS_BADGE_STYLES[status] || STATUS_BADGE_STYLES.Submitted;
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap',
        style.bg,
        style.text,
        style.border,
        className
      )}
    >
      <span className={cn('h-1.5 w-1.5 rounded-full', style.dot)} aria-hidden="true" />
      {status}
    </span>
  );
}
