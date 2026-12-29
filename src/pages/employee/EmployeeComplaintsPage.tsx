import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search } from 'lucide-react';
import { EmployeeShell } from './EmployeeShell';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { EmptyState } from '@/components/common/EmptyState';
import { Card, CardContent } from '@/components/ui/card';
import { Input, SelectNative } from '@/components/ui/form-controls';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useAuth } from '@/contexts/AuthContext';
import { listOfficerComplaints } from '@/services/complaintService';
import { COMPLAINT_STATUSES, RESOLVED_STATUSES } from '@/lib/constants';
import { formatDateOnly, isDeadlinePast } from '@/lib/utils';
import type { Complaint } from '@/types';

export function EmployeeComplaintsPage() {
  const { profile } = useAuth();
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [overdueOnly, setOverdueOnly] = useState(false);

  useEffect(() => {
    if (!profile) return;
    listOfficerComplaints(profile)
      .then(setComplaints)
      .finally(() => setLoading(false));
  }, [profile]);

  const filtered = useMemo(() => {
    return complaints.filter((c) => {
      if (statusFilter && c.status !== statusFilter) return false;
      if (
        overdueOnly &&
        (RESOLVED_STATUSES.includes(c.status) || c.status === 'Rejected' || !isDeadlinePast(c.escalationDeadline))
      ) {
        return false;
      }
      const q = search.trim().toLowerCase();
      if (!q) return true;
      return (
        c.complaintId.toLowerCase().includes(q) ||
        c.citizenName.toLowerCase().includes(q) ||
        c.title.toLowerCase().includes(q) ||
        (c.wardName || '').toLowerCase().includes(q)
      );
    });
  }, [complaints, search, statusFilter, overdueOnly]);

  return (
    <EmployeeShell>
      <PageHeader
        title="Complaint Management Queue"
        description="Review, investigate, update, and resolve grievances within your authorized jurisdiction."
      />

      <Card>
        <CardContent className="p-5 space-y-4">
          <div className="flex flex-col md:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="h-4 w-4 text-muted-foreground absolute left-3 top-3" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by ref #, citizen name, title, or ward…"
                className="pl-9"
              />
            </div>
            <SelectNative
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="md:w-48"
            >
              <option value="">All Statuses</option>
              {COMPLAINT_STATUSES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </SelectNative>
            <Button
              type="button"
              variant={overdueOnly ? 'destructive' : 'outline'}
              onClick={() => setOverdueOnly((v) => !v)}
            >
              {overdueOnly ? 'Showing Overdue' : 'Overdue Only'}
            </Button>
          </div>

          {loading ? (
            <p className="py-10 text-center text-sm text-muted-foreground">Loading…</p>
          ) : filtered.length === 0 ? (
            <EmptyState
              title="No complaints found"
              description="No grievances match the current filter inside your authorized jurisdiction."
            />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Reference #</TableHead>
                  <TableHead>Citizen Name</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Location</TableHead>
                  <TableHead>Submitted</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Assigned Officer</TableHead>
                  <TableHead>Level</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((c) => (
                  <TableRow key={c.id}>
                    <TableCell className="font-mono text-xs font-semibold text-navy-700 whitespace-nowrap">
                      {c.complaintId}
                    </TableCell>
                    <TableCell className="font-medium">{c.citizenName}</TableCell>
                    <TableCell className="text-muted-foreground">{c.categoryName || c.category}</TableCell>
                    <TableCell className="text-xs text-muted-foreground max-w-[180px] truncate">
                      {[c.wardName, c.villageName, c.mandalName].filter(Boolean).join(', ')}
                    </TableCell>
                    <TableCell className="whitespace-nowrap">{formatDateOnly(c.createdAt)}</TableCell>
                    <TableCell><StatusBadge status={c.status} /></TableCell>
                    <TableCell className="text-xs">{c.assignedOfficerName || 'Unassigned'}</TableCell>
                    <TableCell className="font-medium">L{c.currentEscalationLevel}</TableCell>
                    <TableCell className="text-right">
                      <Button asChild size="sm">
                        <Link to={`/employee/complaints/${c.id}`}>Manage</Link>
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </EmployeeShell>
  );
}
