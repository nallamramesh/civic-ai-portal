import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft, Calendar, MapPin, Paperclip, Send, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { EmployeeShell } from './EmployeeShell';
import { StatusBadge } from '@/components/common/StatusBadge';
import { EmptyState } from '@/components/common/EmptyState';
import { ComplaintProgressTracker } from '@/components/complaints/ComplaintProgressTracker';
import { ComplaintTimeline } from '@/components/complaints/ComplaintTimeline';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Label, SelectNative, Textarea } from '@/components/ui/form-controls';
import { useAuth } from '@/contexts/AuthContext';
import { statusUpdateSchema } from '@/lib/validators';
import {
  fetchComplaintById,
  fetchComplaintEscalations,
  fetchComplaintHistory,
  updateComplaintStatusViaFunction,
  uploadAttachments,
} from '@/services/complaintService';
import { extractErrorMessage, formatDateTime, formatFileSize, validateUploadFile } from '@/lib/utils';
import type { Complaint, ComplaintHistoryEntry, EscalationRecord } from '@/types';
import type { z } from 'zod';

type UpdateValues = z.infer<typeof statusUpdateSchema>;

export function EmployeeComplaintDetailPage() {
  const { id } = useParams();
  const { profile } = useAuth();
  const [complaint, setComplaint] = useState<Complaint | null>(null);
  const [history, setHistory] = useState<ComplaintHistoryEntry[]>([]);
  const [escalations, setEscalations] = useState<EscalationRecord[]>([]);
  const [actionFiles, setActionFiles] = useState<File[]>([]);
  const [loading, setLoading] = useState(true);

  const {
    register,
    handleSubmit,
    watch,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<UpdateValues>({
    resolver: zodResolver(statusUpdateSchema),
    defaultValues: {
      status: 'Received',
      remarks: '',
      visibility: 'public',
      rejectionReason: '',
    },
  });

  const selectedStatus = watch('status');

  const loadAll = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [c, h, e] = await Promise.all([
        fetchComplaintById(id),
        fetchComplaintHistory(id, true),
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

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const picked = Array.from(e.target.files || []);
    for (const f of picked) {
      const err = validateUploadFile(f, 'document');
      if (err) {
        toast.error(err);
        e.target.value = '';
        return;
      }
    }
    setActionFiles((prev) => [...prev, ...picked].slice(0, 4));
    e.target.value = '';
  };

  const onSubmit = async (values: UpdateValues) => {
    if (!complaint || !profile?.uid) return;
    try {
      const uploaded =
        actionFiles.length > 0
          ? await uploadAttachments(
              actionFiles,
              'action',
              complaint.id,
              values.status === 'Resolved' ? 'resolution_report' : 'action_photo',
              profile.uid
            )
          : [];

      await updateComplaintStatusViaFunction({
        complaintDocId: complaint.id,
        status: values.status,
        remarks: values.remarks,
        visibility: values.visibility,
        rejectionReason: values.status === 'Rejected' ? values.rejectionReason : undefined,
        attachments: uploaded,
      });

      toast.success(`Status updated to ${values.status}.`);
      setActionFiles([]);
      reset({ status: values.status, remarks: '', visibility: 'public', rejectionReason: '' });
      await loadAll();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  if (loading) {
    return (
      <EmployeeShell>
        <p className="py-12 text-center text-sm text-muted-foreground">Loading complaint record…</p>
      </EmployeeShell>
    );
  }

  if (!complaint) {
    return (
      <EmployeeShell>
        <EmptyState
          title="Complaint Unavailable"
          description="This complaint does not exist or falls outside your authorized jurisdiction."
          action={
            <Button asChild variant="outline">
              <Link to="/employee/complaints">Back to Queue</Link>
            </Button>
          }
        />
      </EmployeeShell>
    );
  }

  return (
    <EmployeeShell>
      <div className="mb-4">
        <Button asChild variant="ghost" size="sm">
          <Link to="/employee/complaints">
            <ArrowLeft className="h-4 w-4" />
            Back to Queue
          </Link>
        </Button>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <div className="xl:col-span-7 space-y-6">
          <Card>
            <CardHeader className="border-b border-border">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-mono text-xs font-semibold text-navy-600">{complaint.complaintId}</p>
                  <CardTitle className="mt-1 text-xl">{complaint.title}</CardTitle>
                  <CardDescription className="mt-0.5">
                    Submitted by {complaint.citizenName} · {complaint.categoryName || complaint.category}
                  </CardDescription>
                </div>
                <StatusBadge status={complaint.status} />
              </div>
            </CardHeader>
            <CardContent className="p-6 space-y-5">
              <ComplaintProgressTracker status={complaint.status} />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm rounded-lg border border-border bg-muted/40 p-4">
                <div>
                  <p className="text-xs text-muted-foreground">Location &amp; Jurisdiction</p>
                  <p className="font-medium flex items-start gap-1 mt-0.5">
                    <MapPin className="h-4 w-4 text-navy-600 shrink-0 mt-0.5" />
                    <span>
                      {[complaint.wardName, complaint.villageName, complaint.mandalName, complaint.districtName]
                        .filter(Boolean)
                        .join(', ')}
                    </span>
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Current Deadline</p>
                  <p className="font-medium flex items-center gap-1 mt-0.5">
                    <Calendar className="h-4 w-4 text-navy-600" />
                    {formatDateTime(complaint.escalationDeadline)}
                  </p>
                </div>
              </div>

              <div className="space-y-1.5">
                <h3 className="text-sm font-semibold text-navy-900">Grievance Details</h3>
                <p className="text-sm leading-relaxed text-slate-800 whitespace-pre-line">
                  {complaint.description}
                </p>
                <p className="text-xs text-muted-foreground">
                  Address: {complaint.address}
                  {complaint.landmark ? ` (Landmark: ${complaint.landmark})` : ''}
                </p>
              </div>

              {complaint.attachments && complaint.attachments.length > 0 && (
                <div className="space-y-2">
                  <h3 className="text-sm font-semibold text-navy-900">Citizen Attachments</h3>
                  <div className="flex flex-wrap gap-2">
                    {complaint.attachments.map((att) => (
                      <a
                        key={att.id}
                        href={att.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded border border-border bg-white px-3 py-1.5 text-xs font-medium text-navy-700 hover:bg-navy-50"
                      >
                        <Paperclip className="h-3.5 w-3.5" />
                        {att.name} ({formatFileSize(att.size)})
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Full Action &amp; Escalation History</CardTitle>
              <CardDescription>Escalation logs are immutable and cannot be deleted.</CardDescription>
            </CardHeader>
            <CardContent>
              <ComplaintTimeline history={history} escalations={escalations} />
            </CardContent>
          </Card>
        </div>

        {/* Action Panel */}
        <div className="xl:col-span-5">
          <Card className="sticky top-20 border-navy-200">
            <CardHeader className="bg-navy-50/60 border-b border-border rounded-t-lg">
              <CardTitle className="text-lg">Record Investigation / Update Status</CardTitle>
              <CardDescription>
                Remarks are mandatory. Public updates immediately notify the citizen.
              </CardDescription>
            </CardHeader>
            <CardContent className="p-5">
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="emp-status">New Status *</Label>
                  <SelectNative id="emp-status" {...register('status')}>
                    <option value="Received">Received (Acknowledge)</option>
                    <option value="Under Review">Under Review</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Action Taken">Action Taken</option>
                    <option value="Resolved">Resolved</option>
                    <option value="Rejected">Rejected</option>
                    <option value="Closed">Closed</option>
                  </SelectNative>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="emp-visibility">Visibility</Label>
                  <SelectNative id="emp-visibility" {...register('visibility')}>
                    <option value="public">Public (Visible to Citizen)</option>
                    <option value="internal">Internal Note (Officers/Admins Only)</option>
                  </SelectNative>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="emp-remarks">Investigation Remarks / Resolution Report *</Label>
                  <Textarea
                    id="emp-remarks"
                    rows={4}
                    placeholder="Document inspection findings, action taken, or next steps…"
                    {...register('remarks')}
                  />
                  {errors.remarks && <p className="text-xs text-destructive">{errors.remarks.message}</p>}
                </div>

                {selectedStatus === 'Rejected' && (
                  <div className="space-y-1.5 rounded-md border border-red-200 bg-red-50/60 p-3">
                    <Label htmlFor="emp-rejection" className="text-red-900">
                      Mandatory Rejection Reason *
                    </Label>
                    <Textarea
                      id="emp-rejection"
                      rows={3}
                      placeholder="Explain clearly why this complaint is being rejected…"
                      {...register('rejectionReason')}
                    />
                    {errors.rejectionReason && (
                      <p className="text-xs text-destructive">{errors.rejectionReason.message}</p>
                    )}
                  </div>
                )}

                <div className="space-y-1.5">
                  <Label htmlFor="emp-files">Action-Taken Photos / Reports (optional, max 4)</Label>
                  <label
                    htmlFor="emp-files"
                    className="flex cursor-pointer items-center justify-center gap-2 rounded-md border border-dashed border-navy-200 bg-navy-50/40 px-4 py-3 text-xs font-medium text-navy-800 hover:bg-navy-50"
                  >
                    <Upload className="h-4 w-4" />
                    Upload Evidence (PDF, JPG, PNG, WebP)
                    <input
                      id="emp-files"
                      type="file"
                      accept="application/pdf,image/jpeg,image/png,image/webp"
                      multiple
                      className="hidden"
                      onChange={handleFileChange}
                    />
                  </label>
                  {actionFiles.map((f, i) => (
                    <div key={i} className="flex items-center justify-between rounded border border-border bg-white px-2.5 py-1 text-xs">
                      <span className="truncate">{f.name}</span>
                      <button
                        type="button"
                        className="text-destructive ml-2"
                        onClick={() => setActionFiles((p) => p.filter((_, idx) => idx !== i))}
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>

                <Button type="submit" className="w-full" disabled={isSubmitting}>
                  <Send className="h-4 w-4" />
                  {isSubmitting ? 'Saving Update…' : 'Submit Status Update'}
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>
    </EmployeeShell>
  );
}
