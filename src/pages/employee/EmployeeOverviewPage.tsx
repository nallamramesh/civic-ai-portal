import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  FileText,
  Inbox,
  RefreshCw,
  TimerOff,
} from 'lucide-react';
import { EmployeeShell } from './EmployeeShell';
import { PageHeader } from '@/components/common/PageHeader';
import { StatCard } from '@/components/common/StatCard';
import { StatusBadge } from '@/components/common/StatusBadge';
import { EmptyState } from '@/components/common/EmptyState';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useAuth } from '@/contexts/AuthContext';
import { listOfficerComplaints } from '@/services/complaintService';
import { INVESTIGATION_STATUSES, RESOLVED_STATUSES } from '@/lib/constants';
import { formatDateOnly, isDeadlinePast } from '@/lib/utils';
import type { Complaint } from '@/types';

export function EmployeeOverviewPage() {
  const { profile } = useAuth();
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!profile) return;
    listOfficerComplaints(profile)
      .then(setComplaints)
      .finally(() => setLoading(false));
  }, [profile]);

  const assigned = complaints.length;
  const newCount = complaints.filter((c) => c.status === 'Assigned' || c.status === 'Submitted').length;
  const pending = complaints.filter((c) => !RESOLVED_STATUSES.includes(c.status) && c.status !== 'Rejected').length;
  const inProgress = complaints.filter((c) => INVESTIGATION_STATUSES.includes(c.status)).length;
  const resolved = complaints.filter((c) => RESOLVED_STATUSES.includes(c.status)).length;
  const overdue = complaints.filter(
    (c) => !RESOLVED_STATUSES.includes(c.status) && c.status !== 'Rejected' && isDeadlinePast(c.escalationDeadline)
  ).length;
  const escalated = complaints.filter((c) => c.status === 'Escalated').length;

  return (
    <EmployeeShell>
      <PageHeader
        title={`Officer Dashboard — ${profile?.designationName || 'Government Employee'}`}
        description={`Jurisdiction: ${[profile?.wardName, profile?.villageName, profile?.mandalName, profile?.districtName].filter(Boolean).join(', ') || 'Assigned Queue'}`}
        actions={
          <Button asChild>
            <Link to="/employee/complaints">Manage Complaints</Link>
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-4">
        <StatCard label="Assigned" value={assigned} icon={<FileText className="h-5 w-5" />} tone="navy" loading={loading} />
        <StatCard label="New" value={newCount} icon={<Inbox className="h-5 w-5" />} tone="blue" loading={loading} />
        <StatCard label="Pending" value={pending} icon={<Clock className="h-5 w-5" />} tone="saffron" loading={loading} />
        <StatCard label="In Progress" value={inProgress} icon={<RefreshCw className="h-5 w-5" />} tone="blue" loading={loading} />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 mb-6">
        <StatCard label="Resolved" value={resolved} icon={<CheckCircle2 className="h-5 w-5" />} tone="green" loading={loading} />
        <StatCard label="Overdue" value={overdue} icon={<TimerOff className="h-5 w-5" />} tone="red" loading={loading} />
        <StatCard label="Escalated" value={escalated} icon={<AlertTriangle className="h-5 w-5" />} tone="saffron" loading={loading} />
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Priority Queue</CardTitle>
          <Button asChild variant="outline" size="sm">
            <Link to="/employee/complaints">View All</Link>
          </Button>
        </CardHeader>
        <CardContent>
          {loading ? (
            <p className="py-8 text-center text-sm text-muted-foreground">Loading assigned grievances…</p>
          ) : complaints.length === 0 ? (
            <EmptyState
              title="No complaints assigned yet"
              description="Complaints submitted within your authorized jurisdiction or directly assigned to you will appear here."
            />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Reference #</TableHead>
                  <TableHead>Citizen</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Deadline</TableHead>
                  <TableHead>Level</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {complaints.slice(0, 8).map((c) => {
                  const late =
                    !RESOLVED_STATUSES.includes(c.status) &&
                    c.status !== 'Rejected' &&
                    isDeadlinePast(c.escalationDeadline);
                  return (
                    <TableRow key={c.id}>
                      <TableCell className="font-mono text-xs font-semibold text-navy-700 whitespace-nowrap">
                        {c.complaintId}
                      </TableCell>
                      <TableCell>{c.citizenName}</TableCell>
                      <TableCell className="text-muted-foreground">{c.categoryName || c.category}</TableCell>
                      <TableCell><StatusBadge status={c.status} /></TableCell>
                      <TableCell className={late ? 'text-red-700 font-semibold whitespace-nowrap' : 'whitespace-nowrap'}>
                        {formatDateOnly(c.escalationDeadline)}
                      </TableCell>
                      <TableCell>L{c.currentEscalationLevel}</TableCell>
                      <TableCell className="text-right">
                        <Button asChild size="sm" variant="outline">
                          <Link to={`/employee/complaints/${c.id}`}>Open</Link>
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </EmployeeShell>
  );
}
