import { AlertTriangle, Check, XCircle } from 'lucide-react';
import { PROGRESS_TRACK_STEPS } from '@/lib/constants';
import { cn } from '@/lib/utils';
import type { ComplaintStatus } from '@/types';

interface ComplaintProgressTrackerProps {
  status: ComplaintStatus;
}

const STATUS_INDEX: Record<ComplaintStatus, number> = {
  Submitted: 0,
  Assigned: 1,
  Received: 2,
  'Under Review': 3,
  'In Progress': 4,
  'Action Taken': 5,
  Resolved: 6,
  Closed: 6,
  Escalated: 3,
  Reopened: 2,
  Rejected: -1,
};

export function ComplaintProgressTracker({ status }: ComplaintProgressTrackerProps) {
  const isRejected = status === 'Rejected';
  const isEscalated = status === 'Escalated';
  const isReopened = status === 'Reopened';
  const currentIdx = STATUS_INDEX[status] ?? 0;

  if (isRejected) {
    return (
      <div className="flex items-center gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">
        <XCircle className="h-5 w-5 shrink-0 text-red-600" />
        <div>
          <p className="font-semibold">Complaint Rejected</p>
          <p className="text-xs text-red-700">Review the mandatory rejection remarks recorded below. Citizens may request reopening if applicable.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full space-y-3">
      {(isEscalated || isReopened) && (
        <div
          className={cn(
            'flex items-center gap-2 rounded-md border px-3 py-2 text-xs font-medium',
            isEscalated
              ? 'border-orange-200 bg-orange-50 text-orange-800'
              : 'border-rose-200 bg-rose-50 text-rose-800'
          )}
        >
          <AlertTriangle className="h-4 w-4 shrink-0" />
          {isEscalated
            ? 'This complaint has been automatically escalated to a higher authority due to an expired deadline.'
            : 'This complaint was reopened by the citizen for fresh investigation.'}
        </div>
      )}

      <div className="overflow-x-auto pb-2">
        <div className="flex items-center min-w-[580px]">
          {PROGRESS_TRACK_STEPS.map((step, idx) => {
            const done = idx < currentIdx || status === 'Resolved' || status === 'Closed';
            const active = idx === currentIdx && status !== 'Resolved' && status !== 'Closed';
            return (
              <div key={step.status} className="flex flex-1 items-center last:flex-none">
                <div className="flex flex-col items-center gap-1.5 text-center w-20">
                  <div
                    className={cn(
                      'flex h-8 w-8 items-center justify-center rounded-full border-2 text-xs font-bold transition-colors',
                      done
                        ? 'border-civicgreen-600 bg-civicgreen-600 text-white'
                        : active
                          ? 'border-navy-700 bg-navy-900 text-white ring-4 ring-navy-100'
                          : 'border-slate-300 bg-white text-slate-400'
                    )}
                  >
                    {done ? <Check className="h-4 w-4" /> : idx + 1}
                  </div>
                  <span
                    className={cn(
                      'text-[11px] font-medium leading-tight',
                      done
                        ? 'text-civicgreen-700'
                        : active
                          ? 'text-navy-900 font-semibold'
                          : 'text-muted-foreground'
                    )}
                  >
                    {step.label}
                  </span>
                </div>
                {idx < PROGRESS_TRACK_STEPS.length - 1 && (
                  <div
                    className={cn(
                      'h-0.5 flex-1 -mt-5 mx-1',
                      idx < currentIdx ? 'bg-civicgreen-600' : 'bg-slate-200'
                    )}
                  />
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
