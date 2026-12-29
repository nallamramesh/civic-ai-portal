import { useEffect, useState } from 'react';
import { SuperAdminShell } from './SuperAdminShell';
import { PageHeader } from '@/components/common/PageHeader';
import { EmptyState } from '@/components/common/EmptyState';
import { Card, CardContent } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { listAuditLogs } from '@/services/adminService';
import { formatDateTime } from '@/lib/utils';
import type { AuditLog } from '@/types';

export function SuperAdminAuditLogsPage() {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    listAuditLogs(150)
      .then(setLogs)
      .finally(() => setLoading(false));
  }, []);

  return (
    <SuperAdminShell>
      <PageHeader
        title="Immutable Audit Logs"
        description="Append-only record of sensitive actions, escalations, status transitions, and administrative changes."
      />
      <Card>
        <CardContent className="p-0">
          {loading ? (
            <p className="py-10 text-center text-sm text-muted-foreground">Loading audit trail…</p>
          ) : logs.length === 0 ? (
            <div className="p-6">
              <EmptyState title="No audit logs yet" description="Audit entries are generated automatically by Cloud Functions." />
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Timestamp</TableHead>
                  <TableHead>Action</TableHead>
                  <TableHead>Actor</TableHead>
                  <TableHead>Summary</TableHead>
                  <TableHead>Entity</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {logs.map((log) => (
                  <TableRow key={log.id}>
                    <TableCell className="whitespace-nowrap text-xs">{formatDateTime(log.createdAt)}</TableCell>
                    <TableCell className="font-mono text-xs text-navy-700">{log.action}</TableCell>
                    <TableCell className="text-xs">
                      <span className="font-medium">{log.actorName}</span>
                      <div className="text-muted-foreground">{log.actorRole}</div>
                    </TableCell>
                    <TableCell className="text-sm">{log.summary}</TableCell>
                    <TableCell className="font-mono text-xs text-muted-foreground">
                      {log.entityType}/{log.entityId.slice(0, 8)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </SuperAdminShell>
  );
}
