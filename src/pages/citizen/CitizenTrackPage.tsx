import { useState } from 'react';
import { Search, AlertCircle } from 'lucide-react';
import { CitizenShell } from './CitizenShell';
import { PageHeader } from '@/components/common/PageHeader';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/form-controls';
import { Button } from '@/components/ui/button';
import { StatusBadge } from '@/components/common/StatusBadge';
import { ComplaintProgressTracker } from '@/components/complaints/ComplaintProgressTracker';
import { ComplaintTimeline } from '@/components/complaints/ComplaintTimeline';
import { trackComplaintPublicly } from '@/services/complaintService';
import { extractErrorMessage, formatDateTime } from '@/lib/utils';
import type { TrackComplaintResult } from '@/types';

export function CitizenTrackPage() {
  const [refNumber, setRefNumber] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<TrackComplaintResult | null>(null);

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!refNumber.trim()) return;
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const data = await trackComplaintPublicly(refNumber);
      setResult(data);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <CitizenShell>
      <PageHeader
        title="Track Complaint"
        description="Look up the latest public status and escalation timeline for any grievance reference number."
      />

      <Card className="mb-6">
        <CardContent className="p-5">
          <form onSubmit={handleTrack} className="flex flex-col sm:flex-row gap-3">
            <Input
              value={refNumber}
              onChange={(e) => setRefNumber(e.target.value)}
              placeholder="Enter reference number e.g. GRV-2026-000001"
              className="font-mono uppercase"
            />
            <Button type="submit" disabled={loading}>
              <Search className="h-4 w-4" />
              {loading ? 'Searching…' : 'Track'}
            </Button>
          </form>
        </CardContent>
      </Card>

      {error && (
        <div className="mb-6 flex items-start gap-2 rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {result && (
        <div className="space-y-6">
          <Card>
            <CardHeader className="border-b border-border flex flex-row items-start justify-between gap-3">
              <div>
                <p className="font-mono text-xs font-semibold text-navy-600">{result.complaintId}</p>
                <CardTitle className="mt-1">{result.title}</CardTitle>
                <p className="text-xs text-muted-foreground mt-1">
                  {result.categoryName} · {result.currentAuthority} (Level {result.currentEscalationLevel}) · Updated {formatDateTime(result.updatedAt)}
                </p>
              </div>
              <StatusBadge status={result.status} />
            </CardHeader>
            <CardContent className="p-6">
              <ComplaintProgressTracker status={result.status} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Timeline</CardTitle>
            </CardHeader>
            <CardContent>
              <ComplaintTimeline
                history={result.history.map((h) => ({ ...h, actorRole: h.actorRole as any }))}
                escalations={result.escalations}
              />
            </CardContent>
          </Card>
        </div>
      )}
    </CitizenShell>
  );
}
