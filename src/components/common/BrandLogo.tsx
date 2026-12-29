import { cn } from '@/lib/utils';

interface BrandLogoProps {
  className?: string;
  inverted?: boolean;
  compact?: boolean;
}

export function BrandLogo({ className, inverted = false, compact = false }: BrandLogoProps) {
  return (
    <div className={cn('inline-flex items-center gap-2.5 select-none', className)}>
      {/* Independent geometric shield-check emblem (not an official government seal) */}
      <svg
        width="34"
        height="34"
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect
          width="36"
          height="36"
          rx="7"
          fill={inverted ? '#FFFFFF' : '#0F2942'}
        />
        <path
          d="M18 6.5L28 11V17.5C28 23.6 23.7 28.6 18 30C12.3 28.6 8 23.6 8 17.5V11L18 6.5Z"
          stroke={inverted ? '#0F2942' : '#FFFFFF'}
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path
          d="M13.5 18.2L16.7 21.4L22.8 14.8"
          stroke="#D97706"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <div className="flex flex-col leading-tight">
        <span
          className={cn(
            'text-base font-bold tracking-tight',
            inverted ? 'text-white' : 'text-navy-900'
          )}
        >
          Civic AI
        </span>
        {!compact && (
          <span
            className={cn(
              'text-[11px] font-medium tracking-wide',
              inverted ? 'text-navy-200' : 'text-muted-foreground'
            )}
          >
            Grievance Redressal Portal
          </span>
        )}
      </div>
    </div>
  );
}
