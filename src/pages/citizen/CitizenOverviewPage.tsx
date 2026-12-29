import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, CheckCircle2, Clock, FilePlus2, FileText, RefreshCw } from 'lucide-react';
import { CitizenShell } from './CitizenShell';
import { PageHeader } from '@/components/common/PageHeader';
import { StatCard } from '@/components/common/StatCard';
import { StatusBadge } from '@/components/common/StatusBadge';
import { EmptyState } from '@/components/common/EmptyState';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useAuth } from '@/contexts/AuthContext';
import { listCitizenComplaints } from '@/services/complaintService';
import { INVESTIGATION_STATUSES, RESOLVED_STATUSES } from '@/lib/constants';
import { formatDateOnly } from '@/lib/utils';
import type { Complaint } from '@/types';

export function CitizenOverviewPage() {
  const { profile } = useAuth();
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!profile?.uid) return;
    listCitizenComplaints(profile.uid)
      .then(setComplaints)
      .finally(() => setLoading(false));
  }, [profile?.uid]);

  const total = complaints.length;
  const resolved = complaints.filter((c) => RESOLVED_STATUSES.includes(c.status)).length;
  const inProgress = complaints.filter((c) => INVESTIGATION_STATUSES.includes(c.status)).length;
  const escalated = complaints.filter((c) => c.status === 'Escalated').length;
  const pending = complaints.filter(
    (c) => !RESOLVED_STATUSES.includes(c.status) && c.status !== 'Rejected'
  ).length;

  return (
    <CitizenShell>
      <PageHeader
        title={`Welcome, ${profile?.fullName || 'Citizen'}`}
        description="Monitor your submitted public grievances, responsible authorities, and escalations."
        actions={
          <Button asChild>
            <Link to="/citizen/submit">
              <FilePlus2 className="h-4 w-4" />
              Submit Complaint
            </Link>
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5 mb-6">
        <StatCard label="Total" value={total} icon={<FileText className="h-5 w-5" />} tone="navy" loading={loading} />
        <StatCard label="Pending" value={pending} icon={<Clock className="h-5 w-5" />} tone="saffron" loading={loading} />
        <StatCard label="In Progress" value={inProgress} icon={<RefreshCw className="h-5 w-5" />} tone="blue" loading={loading} />
        <StatCard label="Resolved" value={resolved} icon={<CheckCircle2 className="h-5 w-5" />} tone="green" loading={loading} />
        <StatCard label="Escalated" value={escalated} icon={<AlertTriangle className="h-5 w-5" />} tone="red" loading={loading} />
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Recent Complaints</CardTitle>
          <Button asChild variant="outline" size="sm">
            <Link to="/citizen/complaints">View All</Link>
          </Button>
        </CardHeader>
        <CardContent>
          {loading ? (
            <p className="py-8 text-center text-sm text-muted-foreground">Loading your complaints…</p>
          ) : complaints.length === 0 ? (
            <EmptyState
              title="No complaints submitted yet"
              description="Report a public service issue in your ward to receive a unique tracking reference number and live status updates."
              action={
                <Button asChild>
                  <Link to="/citizen/submit">Submit Your First Complaint</Link>
                </Button>
              }
            />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Reference #</TableHead>
                  <TableHead>Title</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Current Authority</TableHead>
                  <TableHead>Submitted</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {complaints.slice(0, 6).map((c) => (
                  <TableRow key={c.id}>
                    <TableCell className="font-mono text-xs font-semibold text-navy-700 whitespace-nowrap">
                      {c.complaintId}
                    </TableCell>
                    <TableCell className="max-w-[240px] truncate font-medium">{c.title}</TableCell>
                    <TableCell className="text-muted-foreground">{c.categoryName || c.category}</TableCell>
                    <TableCell><StatusBadge status={c.status} /></TableCell>
                    <TableCell>{c.currentAuthority}</TableCell>
                    <TableCell className="whitespace-nowrap">{formatDateOnly(c.createdAt)}</TableCell>
                    <TableCell className="text-right">
                      <Button asChild variant="outline" size="sm">
                        <Link to={`/citizen/complaints/${c.id}`}>View</Link>
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </CitizenShell>
  );
}
