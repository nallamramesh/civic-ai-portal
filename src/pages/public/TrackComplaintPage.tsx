import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, Calendar, MapPin, ShieldCheck, AlertCircle } from 'lucide-react';
import { PublicLayout } from '@/components/layout/PublicLayout';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/form-controls';
import { Button } from '@/components/ui/button';
import { StatusBadge } from '@/components/common/StatusBadge';
import { EmptyState } from '@/components/common/EmptyState';
import { ComplaintProgressTracker } from '@/components/complaints/ComplaintProgressTracker';
import { ComplaintTimeline } from '@/components/complaints/ComplaintTimeline';
import { trackComplaintPublicly } from '@/services/complaintService';
import { isFirebaseConfigured } from '@/lib/firebase';
import { extractErrorMessage, formatDateTime, isDeadlinePast } from '@/lib/utils';
import type { TrackComplaintResult } from '@/types';

export function TrackComplaintPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialRef = searchParams.get('ref') || '';
  const [queryRef, setQueryRef] = useState(initialRef);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<TrackComplaintResult | null>(null);

  const performLookup = async (refNumber: string) => {
    const cleaned = refNumber.trim().toUpperCase();
    if (!cleaned) return;
    if (!isFirebaseConfigured) {
      setError('Firebase is not configured yet. Connect your Firebase project in .env to track live complaints.');
      return;
    }
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const data = await trackComplaintPublicly(cleaned);
      setResult(data);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialRef) {
      void performLookup(initialRef);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSearchParams(queryRef.trim() ? { ref: queryRef.trim().toUpperCase() } : {});
    void performLookup(queryRef);
  };

  return (
    <PublicLayout>
      <section className="bg-navy-900 text-white py-12">
        <div className="container max-w-4xl">
          <h1 className="font-display text-3xl sm:text-4xl font-bold">Track Your Complaint</h1>
          <p className="mt-2 text-navy-100 text-sm sm:text-base">
            Enter your unique grievance reference number (for example, GRV-2026-000001) to view real-time status and escalation history.
          </p>

          <form onSubmit={handleSubmit} className="mt-6 flex flex-col sm:flex-row gap-3">
            <Input
              value={queryRef}
              onChange={(e) => setQueryRef(e.target.value)}
              placeholder="Enter reference number e.g. GRV-2026-000001"
              className="h-12 bg-white text-navy-900 text-base font-mono uppercase tracking-wide"
              aria-label="Complaint reference number"
            />
            <Button type="submit" size="lg" variant="saffron" className="h-12 px-8 shrink-0" disabled={loading}>
              <Search className="h-4 w-4" />
              {loading ? 'Searching…' : 'Track Status'}
            </Button>
          </form>
        </div>
      </section>

      <section className="container max-w-4xl py-10 space-y-6">
        {error && (
          <div className="flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">
            <AlertCircle className="h-5 w-5 shrink-0 mt-0.5 text-red-600" />
            <p>{error}</p>
          </div>
        )}

        {!result && !loading && !error && (
          <EmptyState
            icon={<Search className="h-6 w-6" />}
            title="Enter a Reference Number Above"
            description="Public tracking displays sanitized progress updates, responsible authority, and escalation timeline without exposing personal citizen information."
          />
        )}

        {result && (
          <div className="space-y-6">
            <Card>
              <CardHeader className="border-b border-border pb-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-mono font-semibold text-navy-600">{result.complaintId}</p>
                    <CardTitle className="mt-1 text-xl">{result.title}</CardTitle>
                    <CardDescription className="mt-1">{result.categoryName}</CardDescription>
                  </div>
                  <StatusBadge status={result.status} />
                </div>
              </CardHeader>
              <CardContent className="p-6 space-y-6">
                <ComplaintProgressTracker status={result.status} />

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 rounded-lg bg-muted/50 border border-border p-4 text-sm">
                  <div>
                    <p className="text-xs font-medium text-muted-foreground">Current Authority</p>
                    <p className="mt-0.5 font-semibold text-navy-900 flex items-center gap-1.5">
                      <ShieldCheck className="h-4 w-4 text-navy-600 shrink-0" />
                      {result.currentAuthority}
                    </p>
                    <p className="text-xs text-muted-foreground">Level {result.currentEscalationLevel}</p>
                  </div>
                  <div>
                    <p className="text-xs font-medium text-muted-foreground">Jurisdiction</p>
                    <p className="mt-0.5 font-medium text-navy-900 flex items-start gap-1">
                      <MapPin className="h-4 w-4 text-navy-600 shrink-0 mt-0.5" />
                      <span>
                        {[result.wardName, result.villageName, result.mandalName, result.districtName]
                          .filter(Boolean)
                          .join(', ') || '—'}
                      </span>
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-medium text-muted-foreground">Submitted On</p>
                    <p className="mt-0.5 font-medium text-navy-900 flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5 text-navy-600" />
                      {formatDateTime(result.createdAt)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-medium text-muted-foreground">
                      {result.resolvedAt ? 'Resolved On' : 'Current SLA Deadline'}
                    </p>
                    <p
                      className={`mt-0.5 font-medium ${
                        !result.resolvedAt && isDeadlinePast(result.escalationDeadline)
                          ? 'text-red-700'
                          : 'text-navy-900'
                      }`}
                    >
                      {formatDateTime(result.resolvedAt || result.escalationDeadline)}
                    </p>
                  </div>
                </div>

                {result.resolutionRemarks && (
                  <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm">
                    <p className="font-semibold text-emerald-900">Resolution Remarks</p>
                    <p className="mt-1 text-emerald-800 whitespace-pre-line">{result.resolutionRemarks}</p>
                  </div>
                )}

                {result.rejectionReason && (
                  <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm">
                    <p className="font-semibold text-red-900">Rejection Reason</p>
                    <p className="mt-1 text-red-800 whitespace-pre-line">{result.rejectionReason}</p>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Activity &amp; Escalation Timeline</CardTitle>
                <CardDescription>
                  Publicly visible actions recorded by the system and responsible authorities.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ComplaintTimeline
                  history={result.history.map((h) => ({
                    ...h,
                    actorRole: h.actorRole as any,
                  }))}
                  escalations={result.escalations}
                />
              </CardContent>
            </Card>
          </div>
        )}
      </section>
    </PublicLayout>
  );
}
