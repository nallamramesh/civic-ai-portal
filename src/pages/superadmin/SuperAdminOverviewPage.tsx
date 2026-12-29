import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Activity, FileText, ScrollText, Shield, Users } from 'lucide-react';
import { SuperAdminShell } from './SuperAdminShell';
import { PageHeader } from '@/components/common/PageHeader';
import { StatCard } from '@/components/common/StatCard';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { listAdmins, listAuditLogs, listEmployees } from '@/services/adminService';
import { listAllComplaints } from '@/services/complaintService';
import { formatDateTime } from '@/lib/utils';
import type { AuditLog } from '@/types';

export function SuperAdminOverviewPage() {
  const [counts, setCounts] = useState({ admins: 0, employees: 0, complaints: 0, logs: 0 });
  const [recentLogs, setRecentLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([listAdmins(), listEmployees(), listAllComplaints(), listAuditLogs(8)])
      .then(([a, e, c, l]) => {
        setCounts({ admins: a.length, employees: e.length, complaints: c.length, logs: l.length });
        setRecentLogs(l);
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <SuperAdminShell>
      <PageHeader
        title="Super Administrator Overview"
        description="Global governance, administrator provisioning, role permissions, system configuration, and immutable audit logs."
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-6">
        <StatCard label="Administrators" value={counts.admins} icon={<Shield className="h-5 w-5" />} tone="navy" loading={loading} />
        <StatCard label="Employees" value={counts.employees} icon={<Users className="h-5 w-5" />} tone="blue" loading={loading} />
        <StatCard label="Total Grievances" value={counts.complaints} icon={<FileText className="h-5 w-5" />} tone="green" loading={loading} />
        <StatCard label="Recent Audit Events" value={counts.logs} icon={<Activity className="h-5 w-5" />} tone="saffron" loading={loading} />
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-base">Recent System Activity</CardTitle>
            <CardDescription>Latest immutable audit log entries recorded by backend Cloud Functions.</CardDescription>
          </div>
          <Button asChild variant="outline" size="sm">
            <Link to="/super-admin/audit-logs">
              <ScrollText className="h-4 w-4" /> View All Logs
            </Link>
          </Button>
        </CardHeader>
        <CardContent>
          {recentLogs.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">No audit events recorded yet.</p>
          ) : (
            <div className="space-y-2.5">
              {recentLogs.map((log) => (
                <div key={log.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-md border border-border bg-white p-3 text-sm">
                  <div>
                    <p className="font-medium text-navy-900">{log.summary}</p>
                    <p className="text-xs text-muted-foreground">
                      <span className="font-mono">{log.action}</span> · By {log.actorName} ({log.actorRole})
                    </p>
                  </div>
                  <span className="text-xs text-muted-foreground whitespace-nowrap">
                    {formatDateTime(log.createdAt)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </SuperAdminShell>
  );
}
