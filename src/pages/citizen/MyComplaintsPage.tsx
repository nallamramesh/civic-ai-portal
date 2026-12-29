import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { FilePlus2, Search } from 'lucide-react';
import { CitizenShell } from './CitizenShell';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { EmptyState } from '@/components/common/EmptyState';
import { Card, CardContent } from '@/components/ui/card';
import { Input, SelectNative } from '@/components/ui/form-controls';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useAuth } from '@/contexts/AuthContext';
import { listCitizenComplaints } from '@/services/complaintService';
import { COMPLAINT_STATUSES } from '@/lib/constants';
import { formatDateOnly } from '@/lib/utils';
import type { Complaint } from '@/types';

export function MyComplaintsPage() {
  const { profile } = useAuth();
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  useEffect(() => {
    if (!profile?.uid) return;
    listCitizenComplaints(profile.uid)
      .then(setComplaints)
      .finally(() => setLoading(false));
  }, [profile?.uid]);

  const filtered = useMemo(() => {
    return complaints.filter((c) => {
      const matchStatus = !statusFilter || c.status === statusFilter;
      const q = searchTerm.trim().toLowerCase();
      const matchText =
        !q ||
        c.complaintId.toLowerCase().includes(q) ||
        c.title.toLowerCase().includes(q) ||
        (c.categoryName || c.category).toLowerCase().includes(q);
      return matchStatus && matchText;
    });
  }, [complaints, searchTerm, statusFilter]);

  return (
    <CitizenShell>
      <PageHeader
        title="My Complaints"
        description="Complete history of grievances submitted under your citizen account."
        actions={
          <Button asChild>
            <Link to="/citizen/submit">
              <FilePlus2 className="h-4 w-4" />
              New Complaint
            </Link>
          </Button>
        }
      />

      <Card>
        <CardContent className="p-5 space-y-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="h-4 w-4 text-muted-foreground absolute left-3 top-3" />
              <Input
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search by reference #, title, or category…"
                className="pl-9"
              />
            </div>
            <SelectNative
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="sm:w-52"
              aria-label="Filter by status"
            >
              <option value="">All Statuses</option>
              {COMPLAINT_STATUSES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </SelectNative>
          </div>

          {loading ? (
            <p className="py-10 text-center text-sm text-muted-foreground">Loading…</p>
          ) : filtered.length === 0 ? (
            <EmptyState
              title="No matching complaints"
              description={
                complaints.length === 0
                  ? 'You have not submitted any complaints yet.'
                  : 'Try adjusting your search query or status filter.'
              }
            />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Reference #</TableHead>
                  <TableHead>Complaint Title</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Submitted</TableHead>
                  <TableHead>Current Status</TableHead>
                  <TableHead>Responsible Authority</TableHead>
                  <TableHead>Last Updated</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((c) => (
                  <TableRow key={c.id}>
                    <TableCell className="font-mono text-xs font-semibold text-navy-700 whitespace-nowrap">
                      {c.complaintId}
                    </TableCell>
                    <TableCell className="font-medium max-w-[240px] truncate">{c.title}</TableCell>
                    <TableCell className="text-muted-foreground">{c.categoryName || c.category}</TableCell>
                    <TableCell className="whitespace-nowrap">{formatDateOnly(c.createdAt)}</TableCell>
                    <TableCell><StatusBadge status={c.status} /></TableCell>
                    <TableCell>{c.currentAuthority}</TableCell>
                    <TableCell className="whitespace-nowrap">{formatDateOnly(c.updatedAt)}</TableCell>
                    <TableCell className="text-right">
                      <Button asChild variant="outline" size="sm">
                        <Link to={`/citizen/complaints/${c.id}`}>Open</Link>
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
