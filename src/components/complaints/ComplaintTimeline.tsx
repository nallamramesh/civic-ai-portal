import { ArrowUpRight, Clock, Lock, Paperclip } from 'lucide-react';
import { StatusBadge } from '@/components/common/StatusBadge';
import { formatDateTime, getRoleLabel } from '@/lib/utils';
import type { ComplaintHistoryEntry, EscalationRecord } from '@/types';

interface ComplaintTimelineProps {
  history: Array<
    Pick<ComplaintHistoryEntry, 'newStatus' | 'remarks' | 'actorName' | 'actorRole' | 'createdAt'> & {
      id?: string;
      visibility?: 'public' | 'internal';
      attachments?: ComplaintHistoryEntry['attachments'];
    }
  >;
  escalations?: Array<
    Pick<
      EscalationRecord,
      'fromLevel' | 'toLevel' | 'fromAuthority' | 'toAuthority' | 'reason' | 'createdAt'
    > & { id?: string }
  >;
}

export function ComplaintTimeline({ history, escalations = [] }: ComplaintTimelineProps) {
  if (history.length === 0 && escalations.length === 0) {
    return (
      <p className="text-sm text-muted-foreground py-4">
        No activity history entries have been recorded yet.
      </p>
    );
  }

  return (
    <div className="space-y-6">
      {escalations.length > 0 && (
        <div className="rounded-lg border border-orange-200 bg-orange-50/60 p-4 space-y-3">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-orange-800 flex items-center gap-1.5">
            <ArrowUpRight className="h-4 w-4" />
            Escalation History ({escalations.length})
          </h4>
          <div className="space-y-2.5">
            {escalations.map((esc, i) => (
              <div
                key={esc.id || i}
                className="rounded-md border border-orange-200 bg-white p-3 text-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-navy-900">
                    Level {esc.fromLevel} ({esc.fromAuthority}) → Level {esc.toLevel} ({esc.toAuthority})
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {formatDateTime(esc.createdAt)}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-700">{esc.reason}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      <ol className="relative border-l-2 border-navy-100 ml-3 space-y-6">
        {history.map((entry, idx) => (
          <li key={entry.id || idx} className="ml-6">
            <span className="absolute -left-[9px] mt-1.5 flex h-4 w-4 items-center justify-center rounded-full border-2 border-white bg-navy-600 ring-2 ring-navy-100" />
            <div className="rounded-lg border border-border bg-white p-4 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge status={entry.newStatus} />
                  {entry.visibility === 'internal' && (
                    <span className="inline-flex items-center gap-1 rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700">
                      <Lock className="h-3 w-3" />
                      Internal Note
                    </span>
                  )}
                </div>
                <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                  <Clock className="h-3 w-3" />
                  {formatDateTime(entry.createdAt)}
                </span>
              </div>
              <p className="mt-2.5 text-sm leading-relaxed text-slate-800 whitespace-pre-line">
                {entry.remarks}
              </p>
              {entry.attachments && entry.attachments.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {entry.attachments.map((att) => (
                    <a
                      key={att.id}
                      href={att.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded border border-border bg-muted/40 px-2.5 py-1 text-xs font-medium text-navy-700 hover:bg-navy-50"
                    >
                      <Paperclip className="h-3 w-3" />
                      {att.name}
                    </a>
                  ))}
                </div>
              )}
              <p className="mt-2 text-xs text-muted-foreground">
                By <span className="font-medium text-navy-800">{entry.actorName}</span> ·{' '}
                {getRoleLabel(entry.actorRole)}
              </p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
