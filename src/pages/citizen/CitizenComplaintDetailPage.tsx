import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Calendar, MapPin, Paperclip, RotateCcw, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import { CitizenShell } from './CitizenShell';
import { StatusBadge } from '@/components/common/StatusBadge';
import { EmptyState } from '@/components/common/EmptyState';
import { ComplaintProgressTracker } from '@/components/complaints/ComplaintProgressTracker';
import { ComplaintTimeline } from '@/components/complaints/ComplaintTimeline';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea, Label } from '@/components/ui/form-controls';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  fetchComplaintById,
  fetchComplaintEscalations,
  fetchComplaintHistory,
  reopenComplaintViaFunction,
} from '@/services/complaintService';
import { RESOLVED_STATUSES } from '@/lib/constants';
import { extractErrorMessage, formatDateTime, formatFileSize, isDeadlinePast } from '@/lib/utils';
import type { Complaint, ComplaintHistoryEntry, EscalationRecord } from '@/types';

export function CitizenComplaintDetailPage() {
  const { id } = useParams();
  const [complaint, setComplaint] = useState<Complaint | null>(null);
  const [history, setHistory] = useState<ComplaintHistoryEntry[]>([]);
  const [escalations, setEscalations] = useState<EscalationRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [reopenOpen, setReopenOpen] = useState(false);
  const [reopenReason, setReopenReason] = useState('');
  const [reopening, setReopening] = useState(false);

  const loadAll = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [c, h, e] = await Promise.all([
        fetchComplaintById(id),
        fetchComplaintHistory(id, false), // Citizens strictly see public entries only
        fetchComplaintEscalations(id),
      ]);
      setComplaint(c);
      setHistory(h);
      setEscalations(e);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const handleReopen = async () => {
    if (!complaint || reopenReason.trim().length < 10) {
      toast.error('Please enter at least 10 characters explaining why this grievance should be reopened.');
      return;
    }
    setReopening(true);
    try {
      await reopenComplaintViaFunction(complaint.id, reopenReason.trim());
      toast.success('Reopen request submitted successfully.');
      setReopenOpen(false);
      setReopenReason('');
      await loadAll();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setReopening(false);
    }
  };

  if (loading) {
    return (
      <CitizenShell>
        <p className="py-12 text-center text-sm text-muted-foreground">Loading complaint details…</p>
      </CitizenShell>
    );
  }

  if (!complaint) {
    return (
      <CitizenShell>
        <EmptyState
          title="Complaint Not Found"
          description="You may not have access to this record or it does not exist."
          action={
            <Button asChild variant="outline">
              <Link to="/citizen/complaints">Back to My Complaints</Link>
            </Button>
          }
        />
      </CitizenShell>
    );
  }

  const canReopen = RESOLVED_STATUSES.includes(complaint.status) || complaint.status === 'Rejected';

  return (
    <CitizenShell>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <Button asChild variant="ghost" size="sm">
          <Link to="/citizen/complaints">
            <ArrowLeft className="h-4 w-4" />
            Back to My Complaints
          </Link>
        </Button>

        {canReopen && (
          <Dialog open={reopenOpen} onOpenChange={setReopenOpen}>
            <DialogTrigger asChild>
              <Button variant="saffron" size="sm">
                <RotateCcw className="h-4 w-4" />
                Request Reopening
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Request Reopening of {complaint.complaintId}</DialogTitle>
                <DialogDescription>
                  Explain clearly why the issue remains unresolved or why it requires fresh review.
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-2 py-2">
                <Label htmlFor="reopen-reason">Reason for Reopening *</Label>
                <Textarea
                  id="reopen-reason"
                  rows={4}
                  value={reopenReason}
                  onChange={(e) => setReopenReason(e.target.value)}
                  placeholder="Describe the unresolved condition on the ground…"
                />
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setReopenOpen(false)}>Cancel</Button>
                <Button onClick={handleReopen} disabled={reopening}>
                  {reopening ? 'Submitting…' : 'Submit Reopen Request'}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        )}
      </div>

      <div className="space-y-6">
        <Card>
          <CardHeader className="border-b border-border">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="font-mono text-xs font-semibold text-navy-600">{complaint.complaintId}</p>
                <CardTitle className="mt-1 text-xl">{complaint.title}</CardTitle>
                <CardDescription className="mt-0.5">{complaint.categoryName || complaint.category}</CardDescription>
              </div>
              <StatusBadge status={complaint.status} />
            </div>
          </CardHeader>
          <CardContent className="p-6 space-y-6">
            <ComplaintProgressTracker status={complaint.status} />

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 rounded-lg bg-muted/40 border border-border p-4 text-sm">
              <div>
                <p className="text-xs text-muted-foreground">Current Responsible Authority</p>
                <p className="mt-0.5 font-semibold text-navy-900 flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-navy-600 shrink-0" />
                  {complaint.currentAuthority}
                </p>
                <p className="text-xs text-muted-foreground">
                  Escalation Level {complaint.currentEscalationLevel}
                  {complaint.assignedOfficerName ? ` · ${complaint.assignedOfficerName}` : ''}
                </p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Location</p>
                <p className="mt-0.5 font-medium flex items-start gap-1">
                  <MapPin className="h-4 w-4 text-navy-600 shrink-0 mt-0.5" />
                  <span>
                    {[complaint.wardName, complaint.villageName, complaint.mandalName, complaint.districtName]
                      .filter(Boolean)
                      .join(', ')}
                  </span>
                </p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Submitted</p>
                <p className="mt-0.5 font-medium flex items-center gap-1">
                  <Calendar className="h-3.5 w-3.5 text-navy-600" />
                  {formatDateTime(complaint.createdAt)}
                </p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">
                  {complaint.resolvedAt ? 'Resolved At' : 'SLA Deadline'}
                </p>
                <p
                  className={`mt-0.5 font-medium ${
                    !complaint.resolvedAt && isDeadlinePast(complaint.escalationDeadline)
                      ? 'text-red-700'
                      : 'text-navy-900'
                  }`}
                >
                  {formatDateTime(complaint.resolvedAt || complaint.escalationDeadline)}
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <h3 className="text-sm font-semibold text-navy-900">Description</h3>
              <p className="text-sm leading-relaxed text-slate-700 whitespace-pre-line">
                {complaint.description}
              </p>
              <p className="text-xs text-muted-foreground">
                Address: {complaint.address}
                {complaint.landmark ? ` (Landmark: ${complaint.landmark})` : ''}
              </p>
            </div>

            {complaint.attachments && complaint.attachments.length > 0 && (
              <div className="space-y-2">
                <h3 className="text-sm font-semibold text-navy-900">Submitted Attachments</h3>
                <div className="flex flex-wrap gap-2">
                  {complaint.attachments.map((att) => (
                    <a
                      key={att.id}
                      href={att.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-md border border-border bg-white px-3 py-1.5 text-xs font-medium text-navy-700 hover:bg-navy-50"
                    >
                      <Paperclip className="h-3.5 w-3.5" />
                      {att.name} ({formatFileSize(att.size)})
                    </a>
                  ))}
                </div>
              </div>
            )}

            {complaint.actionAttachments && complaint.actionAttachments.length > 0 && (
              <div className="space-y-2">
                <h3 className="text-sm font-semibold text-emerald-900">Action-Taken Evidence</h3>
                <div className="flex flex-wrap gap-2">
                  {complaint.actionAttachments.map((att) => (
                    <a
                      key={att.id}
                      href={att.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-800 hover:bg-emerald-100"
                    >
                      <Paperclip className="h-3.5 w-3.5" />
                      {att.name}
                    </a>
                  ))}
                </div>
              </div>
            )}

            {complaint.resolutionRemarks && (
              <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm">
                <p className="font-semibold text-emerald-900">Resolution Remarks</p>
                <p className="mt-1 text-emerald-800 whitespace-pre-line">{complaint.resolutionRemarks}</p>
              </div>
            )}

            {complaint.rejectionReason && (
              <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm">
                <p className="font-semibold text-red-900">Rejection Reason</p>
                <p className="mt-1 text-red-800 whitespace-pre-line">{complaint.rejectionReason}</p>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Progress &amp; Escalation Timeline</CardTitle>
          </CardHeader>
          <CardContent>
            <ComplaintTimeline history={history} escalations={escalations} />
          </CardContent>
        </Card>
      </div>
    </CitizenShell>
  );
}
