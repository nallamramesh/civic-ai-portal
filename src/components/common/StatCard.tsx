import type { ReactNode } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';

interface StatCardProps {
  label: string;
  value: string | number;
  icon: ReactNode;
  helperText?: string;
  tone?: 'navy' | 'blue' | 'saffron' | 'green' | 'red';
  loading?: boolean;
}

const toneClasses: Record<NonNullable<StatCardProps['tone']>, string> = {
  navy: 'bg-navy-50 text-navy-800',
  blue: 'bg-sky-50 text-sky-800',
  saffron: 'bg-saffron-50 text-saffron-700',
  green: 'bg-civicgreen-50 text-civicgreen-700',
  red: 'bg-red-50 text-red-700',
};

export function StatCard({
  label,
  value,
  icon,
  helperText,
  tone = 'navy',
  loading = false,
}: StatCardProps) {
  return (
    <Card className="border-border/90 hover:border-navy-200 transition-colors">
      <CardContent className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              {label}
            </p>
            {loading ? (
              <div className="mt-2 h-8 w-16 animate-pulse rounded bg-muted" />
            ) : (
              <p className="mt-1.5 text-2xl sm:text-3xl font-bold tracking-tight text-navy-900 tabular-nums">
                {value}
              </p>
            )}
            {helperText && (
              <p className="mt-1 text-xs text-muted-foreground truncate">{helperText}</p>
            )}
          </div>
          <div
            className={cn(
              'flex h-10 w-10 shrink-0 items-center justify-center rounded-md',
              toneClasses[tone]
            )}
          >
            {icon}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
