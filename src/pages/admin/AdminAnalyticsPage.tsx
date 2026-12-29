import { useEffect, useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { format } from 'date-fns';
import { toast } from 'sonner';
import { AdminShell } from './AdminShell';
import { PageHeader } from '@/components/common/PageHeader';
import { StatCard } from '@/components/common/StatCard';
import { EmptyState } from '@/components/common/EmptyState';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { listAllComplaints } from '@/services/complaintService';
import { RESOLVED_STATUSES } from '@/lib/constants';
import { exportToCsv, toDate } from '@/lib/utils';
import type { Complaint } from '@/types';
import { AlertTriangle, CheckCircle2, Clock, FileText } from 'lucide-react';

const CHART_COLORS = ['#0F2942', '#1E5A8A', '#1A7F4B', '#D97706', '#64748B', '#0E7490', '#B91C1C'];

export function AdminAnalyticsPage() {
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    listAllComplaints()
      .then(setComplaints)
      .finally(() => setLoading(false));
  }, []);

  const metrics = useMemo(() => {
    const byCategory = new Map<string, number>();
    const byDistrict = new Map<string, number>();
    const byMandal = new Map<string, number>();
    const byMonth = new Map<string, { month: string; submitted: number; resolved: number }>();
    const officerMap = new Map<string, { officer: string; total: number; resolved: number; escalated: number }>();

    let resolvedCount = 0;
    let pendingCount = 0;
    let escalatedCount = 0;
    let resolutionHoursTotal = 0;
    let resolutionHoursCount = 0;

    for (const c of complaints) {
      const cat = c.categoryName || c.category || 'Unspecified';
      byCategory.set(cat, (byCategory.get(cat) || 0) + 1);

      const dist = c.districtName || 'Unspecified';
      byDistrict.set(dist, (byDistrict.get(dist) || 0) + 1);

      const mandal = c.mandalName || 'Unspecified';
      byMandal.set(mandal, (byMandal.get(mandal) || 0) + 1);

      const created = toDate(c.createdAt);
      const monthKey = created ? format(created, 'MMM yyyy') : 'Unknown';
      const entry = byMonth.get(monthKey) || { month: monthKey, submitted: 0, resolved: 0 };
      entry.submitted += 1;

      const isRes = RESOLVED_STATUSES.includes(c.status);
      if (isRes) {
        resolvedCount += 1;
        entry.resolved += 1;
        const resolvedDt = toDate(c.resolvedAt);
        if (created && resolvedDt) {
          resolutionHoursTotal += Math.max(0, (resolvedDt.getTime() - created.getTime()) / (1000 * 60 * 60));
          resolutionHoursCount += 1;
        }
      } else if (c.status !== 'Rejected') {
        pendingCount += 1;
      }

      if (c.status === 'Escalated' || (c.escalationCount || 0) > 0) {
        escalatedCount += 1;
      }

      byMonth.set(monthKey, entry);

      const offName = c.assignedOfficerName || 'Unassigned';
      const off = officerMap.get(offName) || { officer: offName, total: 0, resolved: 0, escalated: 0 };
      off.total += 1;
      if (isRes) off.resolved += 1;
      if ((c.escalationCount || 0) > 0) off.escalated += 1;
      officerMap.set(offName, off);
    }

    const avgResolutionDays =
      resolutionHoursCount > 0 ? (resolutionHoursTotal / resolutionHoursCount / 24).toFixed(1) : '—';

    return {
      resolvedCount,
      pendingCount,
      escalatedCount,
      avgResolutionDays,
      categoryData: Array.from(byCategory.entries()).map(([name, count]) => ({ name, count })),
      districtData: Array.from(byDistrict.entries()).map(([name, count]) => ({ name, count })),
      mandalData: Array.from(byMandal.entries()).map(([name, count]) => ({ name, count })),
      monthlyData: Array.from(byMonth.values()),
      statusPie: [
        { name: 'Resolved / Closed', value: resolvedCount },
        { name: 'Pending / Open', value: pendingCount },
        { name: 'Rejected', value: complaints.filter((c) => c.status === 'Rejected').length },
      ].filter((d) => d.value > 0),
      officerRows: Array.from(officerMap.values()).sort((a, b) => b.total - a.total),
    };
  }, [complaints]);

  const handleExportReport = () => {
    if (complaints.length === 0) {
      toast.info('No database records available to export.');
      return;
    }
    exportToCsv(
      `civic-ai-analytics-summary-${new Date().toISOString().slice(0, 10)}.csv`,
      ['Officer', 'Assigned', 'Resolved', 'Escalated', 'Resolution Rate (%)'],
      metrics.officerRows.map((o) => [
        o.officer,
        o.total,
        o.resolved,
        o.escalated,
        o.total > 0 ? ((o.resolved / o.total) * 100).toFixed(1) : '0',
      ])
    );
    toast.success('Officer performance report exported.');
  };

  return (
    <AdminShell>
      <PageHeader
        title="Analytics & Reports"
        description="Real-time charts computed directly from live Firestore documents. Zero fabricated figures."
        actions={
          <Button variant="outline" onClick={handleExportReport}>
            <Download className="h-4 w-4" />
            Export Performance CSV
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-6">
        <StatCard label="Total Complaints" value={complaints.length} icon={<FileText className="h-5 w-5" />} tone="navy" loading={loading} />
        <StatCard label="Resolved" value={metrics.resolvedCount} icon={<CheckCircle2 className="h-5 w-5" />} tone="green" loading={loading} />
        <StatCard label="Escalated Ever" value={metrics.escalatedCount} icon={<AlertTriangle className="h-5 w-5" />} tone="saffron" loading={loading} />
        <StatCard label="Avg Resolution Time" value={metrics.avgResolutionDays === '—' ? '—' : `${metrics.avgResolutionDays} d`} icon={<Clock className="h-5 w-5" />} tone="blue" loading={loading} />
      </div>

      {complaints.length === 0 && !loading ? (
        <EmptyState
          title="No analytics data available yet"
          description="Charts will populate automatically once real grievances are stored in Cloud Firestore."
        />
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader><CardTitle className="text-base">Complaints by Category</CardTitle></CardHeader>
              <CardContent className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={metrics.categoryData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="count" fill="#0F2942" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card>
              <CardHeader><CardTitle className="text-base">Resolved vs Pending</CardTitle></CardHeader>
              <CardContent className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={metrics.statusPie} dataKey="value" nameKey="name" outerRadius={90} label>
                      {metrics.statusPie.map((_, i) => (
                        <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card>
              <CardHeader><CardTitle className="text-base">Complaints by District</CardTitle></CardHeader>
              <CardContent className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={metrics.districtData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="count" fill="#1E5A8A" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card>
              <CardHeader><CardTitle className="text-base">Monthly Complaint Trends</CardTitle></CardHeader>
              <CardContent className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={metrics.monthlyData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Legend />
                    <Line type="monotone" dataKey="submitted" stroke="#0F2942" strokeWidth={2} />
                    <Line type="monotone" dataKey="resolved" stroke="#1A7F4B" strokeWidth={2} />
                  </LineChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Officer Performance Summary</CardTitle>
              <CardDescription>Computed directly from complaint assignments and escalations.</CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Officer</TableHead>
                    <TableHead>Total Assigned</TableHead>
                    <TableHead>Resolved</TableHead>
                    <TableHead>Escalated</TableHead>
                    <TableHead>Resolution Rate</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {metrics.officerRows.map((o) => (
                    <TableRow key={o.officer}>
                      <TableCell className="font-medium">{o.officer}</TableCell>
                      <TableCell>{o.total}</TableCell>
                      <TableCell className="text-emerald-700 font-medium">{o.resolved}</TableCell>
                      <TableCell className="text-orange-700">{o.escalated}</TableCell>
                      <TableCell>{o.total > 0 ? `${((o.resolved / o.total) * 100).toFixed(1)}%` : '0%'}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </div>
      )}
    </AdminShell>
  );
}
