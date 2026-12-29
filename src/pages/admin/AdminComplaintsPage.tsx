import { useEffect, useMemo, useState } from 'react';
import { Download, Forward, Search } from 'lucide-react';
import { toast } from 'sonner';
import { AdminShell } from './AdminShell';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { EmptyState } from '@/components/common/EmptyState';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input, Label, SelectNative, Textarea } from '@/components/ui/form-controls';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { forwardComplaintViaFunction, listAllComplaints } from '@/services/complaintService';
import { listEmployees } from '@/services/adminService';
import { COMPLAINT_STATUSES } from '@/lib/constants';
import { exportToCsv, extractErrorMessage, formatDateOnly } from '@/lib/utils';
import type { Complaint, UserProfile } from '@/types';

export function AdminComplaintsPage() {
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [employees, setEmployees] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [forwardTarget, setForwardTarget] = useState<Complaint | null>(null);
  const [officerId, setOfficerId] = useState('');
  const [remarks, setRemarks] = useState('');
  const [forwarding, setForwarding] = useState(false);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [c, e] = await Promise.all([listAllComplaints(), listEmployees()]);
      setComplaints(c);
      setEmployees(e.filter((x) => x.accountStatus === 'active'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadAll();
  }, []);

  const filtered = useMemo(() => {
    return complaints.filter((c) => {
      if (statusFilter && c.status !== statusFilter) return false;
      const q = search.trim().toLowerCase();
      if (!q) return true;
      return (
        c.complaintId.toLowerCase().includes(q) ||
        c.title.toLowerCase().includes(q) ||
        c.citizenName.toLowerCase().includes(q) ||
        (c.districtName || '').toLowerCase().includes(q) ||
        (c.wardName || '').toLowerCase().includes(q)
      );
    });
  }, [complaints, search, statusFilter]);

  const handleExport = () => {
    if (filtered.length === 0) {
      toast.info('No records available to export.');
      return;
    }
    exportToCsv(
      `civic-ai-complaints-${new Date().toISOString().slice(0, 10)}.csv`,
      [
        'Reference ID',
        'Title',
        'Category',
        'Citizen Name',
        'District',
        'Mandal',
        'Village',
        'Ward',
        'Status',
        'Authority',
        'Assigned Officer',
        'Escalation Level',
        'Created At',
        'Deadline',
      ],
      filtered.map((c) => [
        c.complaintId,
        c.title,
        c.categoryName || c.category,
        c.citizenName,
        c.districtName,
        c.mandalName,
        c.villageName,
        c.wardName,
        c.status,
        c.currentAuthority,
        c.assignedOfficerName || '',
        c.currentEscalationLevel,
        formatDateOnly(c.createdAt),
        formatDateOnly(c.escalationDeadline),
      ])
    );
    toast.success(`Exported ${filtered.length} rows to CSV.`);
  };

  const handleForward = async () => {
    if (!forwardTarget || !officerId || remarks.trim().length < 5) {
      toast.error('Select an officer and provide forwarding remarks.');
      return;
    }
    setForwarding(true);
    try {
      await forwardComplaintViaFunction(forwardTarget.id, officerId, remarks.trim());
      toast.success(`Complaint ${forwardTarget.complaintId} forwarded.`);
      setForwardTarget(null);
      setOfficerId('');
      setRemarks('');
      await loadAll();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setForwarding(false);
    }
  };

  return (
    <AdminShell>
      <PageHeader
        title="All Complaints"
        description="Monitor every grievance across districts, filter escalated or unresolved records, reassign officers, and export CSV reports."
        actions={
          <Button variant="outline" onClick={handleExport}>
            <Download className="h-4 w-4" />
            Export CSV
          </Button>
        }
      />

      <Card>
        <CardContent className="p-5 space-y-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="h-4 w-4 text-muted-foreground absolute left-3 top-3" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by ref #, title, citizen, district, or ward…"
                className="pl-9"
              />
            </div>
            <SelectNative
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="sm:w-52"
            >
              <option value="">All Statuses</option>
              {COMPLAINT_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
            </SelectNative>
          </div>

          {loading ? (
            <p className="py-10 text-center text-sm text-muted-foreground">Loading complaints…</p>
          ) : filtered.length === 0 ? (
            <EmptyState title="No complaints found" description="Real grievances submitted by citizens will appear here." />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Ref #</TableHead>
                  <TableHead>Title</TableHead>
                  <TableHead>Citizen</TableHead>
                  <TableHead>Location</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Authority</TableHead>
                  <TableHead>Submitted</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((c) => (
                  <TableRow key={c.id}>
                    <TableCell className="font-mono text-xs font-semibold text-navy-700 whitespace-nowrap">{c.complaintId}</TableCell>
                    <TableCell className="font-medium max-w-[200px] truncate">{c.title}</TableCell>
                    <TableCell>{c.citizenName}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">{[c.wardName, c.districtName].filter(Boolean).join(', ')}</TableCell>
                    <TableCell><StatusBadge status={c.status} /></TableCell>
                    <TableCell className="text-xs">
                      {c.currentAuthority} (L{c.currentEscalationLevel})
                      {c.assignedOfficerName && <div className="text-muted-foreground">{c.assignedOfficerName}</div>}
                    </TableCell>
                    <TableCell className="whitespace-nowrap">{formatDateOnly(c.createdAt)}</TableCell>
                    <TableCell className="text-right">
                      <Button size="sm" variant="outline" onClick={() => setForwardTarget(c)}>
                        <Forward className="h-3.5 w-3.5" /> Assign
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Dialog open={!!forwardTarget} onOpenChange={(o) => !o && setForwardTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Assign / Forward {forwardTarget?.complaintId}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div className="space-y-1">
              <Label>Target Active Officer *</Label>
              <SelectNative value={officerId} onChange={(e) => setOfficerId(e.target.value)}>
                <option value="">Select Officer</option>
                {employees.map((e) => (
                  <option key={e.uid} value={e.uid}>
                    {e.fullName} — {e.designationName} ({e.districtName})
                  </option>
                ))}
              </SelectNative>
            </div>
            <div className="space-y-1">
              <Label>Remarks *</Label>
              <Textarea rows={3} value={remarks} onChange={(e) => setRemarks(e.target.value)} placeholder="Reason for manual assignment or forwarding…" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setForwardTarget(null)}>Cancel</Button>
            <Button onClick={handleForward} disabled={forwarding}>{forwarding ? 'Assigning…' : 'Confirm Assignment'}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AdminShell>
  );
}
