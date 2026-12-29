import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  FileText,
  Play,
  Users,
  TimerOff,
} from 'lucide-react';
import { toast } from 'sonner';
import { AdminShell } from './AdminShell';
import { PageHeader } from '@/components/common/PageHeader';
import { StatCard } from '@/components/common/StatCard';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { listAllComplaints } from '@/services/complaintService';
import { listEmployees, triggerManualEscalationCheck } from '@/services/adminService';
import { RESOLVED_STATUSES } from '@/lib/constants';
import { IS_SPARK_FREE_MODE } from '@/lib/firebase';
import { extractErrorMessage, isDeadlinePast } from '@/lib/utils';
import type { Complaint, UserProfile } from '@/types';

export function AdminOverviewPage() {
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [employees, setEmployees] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [runningEscalation, setRunningEscalation] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const [c, e] = await Promise.all([listAllComplaints(), listEmployees()]);
      setComplaints(c);
      setEmployees(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  const handleRunEscalation = async () => {
    setRunningEscalation(true);
    try {
      const res = await triggerManualEscalationCheck();
      toast.success(
        `Escalation check complete: ${res.checked} checked, ${res.escalated} escalated, ${res.skipped} skipped.`
      );
      await loadData();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setRunningEscalation(false);
    }
  };

  const resolved = complaints.filter((c) => RESOLVED_STATUSES.includes(c.status)).length;
  const unresolved = complaints.filter((c) => !RESOLVED_STATUSES.includes(c.status) && c.status !== 'Rejected').length;
  const escalated = complaints.filter((c) => c.status === 'Escalated').length;
  const overdue = complaints.filter(
    (c) => !RESOLVED_STATUSES.includes(c.status) && c.status !== 'Rejected' && isDeadlinePast(c.escalationDeadline)
  ).length;
  const activeEmployees = employees.filter((e) => e.accountStatus === 'active').length;

  return (
    <AdminShell>
      <PageHeader
        title="Administration Overview"
        description="Monitor grievances, officer readiness, jurisdictions, and automated SLA escalations."
        actions={
          <Button onClick={handleRunEscalation} disabled={runningEscalation} variant="saffron">
            <Play className="h-4 w-4" />
            {runningEscalation ? 'Checking Overdue…' : 'Run Escalation Check'}
          </Button>
        }
      />

      {IS_SPARK_FREE_MODE && (
        <div className="mb-5 rounded-md border border-navy-200 bg-navy-50 px-4 py-3 text-xs sm:text-sm text-navy-900">
          <strong className="font-semibold">Free Spark Mode active:</strong> Running on Firebase Authentication and Cloud Firestore only (no Blaze billing, Storage, or Cloud Functions required). Photos are compressed client-side, tracking uses sanitized <code className="rounded bg-white px-1 py-0.5 text-xs border border-navy-200">publicTracking</code> docs, and escalation runs whenever you click <strong>Run Escalation Check</strong>. Set <code className="rounded bg-white px-1 py-0.5 text-xs border border-navy-200">VITE_SPARK_FREE_MODE=false</code> later if you upgrade to Blaze.
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 mb-6">
        <StatCard label="Total Complaints" value={complaints.length} icon={<FileText className="h-5 w-5" />} tone="navy" loading={loading} />
        <StatCard label="Unresolved" value={unresolved} icon={<Clock className="h-5 w-5" />} tone="saffron" loading={loading} />
        <StatCard label="Resolved" value={resolved} icon={<CheckCircle2 className="h-5 w-5" />} tone="green" loading={loading} />
        <StatCard label="Escalated" value={escalated} icon={<AlertTriangle className="h-5 w-5" />} tone="saffron" loading={loading} />
        <StatCard label="Overdue" value={overdue} icon={<TimerOff className="h-5 w-5" />} tone="red" loading={loading} />
        <StatCard label="Active Officers" value={activeEmployees} icon={<Users className="h-5 w-5" />} tone="blue" loading={loading} />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {[
          {
            title: 'Configure Geography',
            desc: 'Add Districts, Mandals, Villages, and Wards stored dynamically in Firestore.',
            to: '/admin/geography',
            cta: 'Manage Geography',
          },
          {
            title: 'Departments & Designations',
            desc: 'Set up service departments, officer designations (Level 1–5), and complaint categories.',
            to: '/admin/categories',
            cta: 'Manage Taxonomy',
          },
          {
            title: 'Escalation Policies',
            desc: 'Define category-specific escalation sequences and SLA deadlines in days.',
            to: '/admin/escalation',
            cta: 'Configure Policies',
          },
          {
            title: 'Government Employees',
            desc: 'Provision official accounts securely via Cloud Functions and assign jurisdictions.',
            to: '/admin/employees',
            cta: 'Manage Employees',
          },
          {
            title: 'All Complaints',
            desc: 'Search, filter, monitor unresolved issues, forward complaints, and export CSV.',
            to: '/admin/complaints',
            cta: 'Open Complaints',
          },
          {
            title: 'Analytics & Reports',
            desc: 'Real-time charts built strictly from live Firestore records with CSV export.',
            to: '/admin/analytics',
            cta: 'View Analytics',
          },
        ].map((card) => (
          <Card key={card.to} className="flex flex-col">
            <CardHeader>
              <CardTitle className="text-base">{card.title}</CardTitle>
              <CardDescription>{card.desc}</CardDescription>
            </CardHeader>
            <CardContent className="mt-auto">
              <Button asChild variant="outline" size="sm">
                <Link to={card.to}>{card.cta}</Link>
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>
    </AdminShell>
  );
}
