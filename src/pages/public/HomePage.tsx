import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  FilePlus2,
  GitBranch,
  Search,
  ShieldCheck,
  TrendingUp,
  Eye,
  Lock,
  Bell,
} from 'lucide-react';
import { PublicLayout } from '@/components/layout/PublicLayout';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { CategoryIcon } from '@/components/common/CategoryIcon';
import { StatCard } from '@/components/common/StatCard';
import { PUBLIC_SERVICE_CATEGORIES } from '@/lib/constants';
import { fetchPublicStats } from '@/services/complaintService';
import { isFirebaseConfigured } from '@/lib/firebase';
import type { PublicPortalStats } from '@/types';

const HOW_IT_WORKS_STEPS = [
  {
    number: '01',
    title: 'Submit Your Complaint',
    description:
      'Register your grievance with location details, clear description, and supporting photographs or documents.',
    icon: <FilePlus2 className="h-5 w-5" />,
  },
  {
    number: '02',
    title: 'Reaches Responsible Authority',
    description:
      'The platform identifies the configured jurisdiction and assigns the grievance to the responsible officer automatically.',
    icon: <GitBranch className="h-5 w-5" />,
  },
  {
    number: '03',
    title: 'Track Progress & Escalation',
    description:
      'Monitor every remark and status update using your unique reference number. Overdue complaints escalate automatically.',
    icon: <TrendingUp className="h-5 w-5" />,
  },
  {
    number: '04',
    title: 'Issue Resolved & Verified',
    description:
      'Receive resolution remarks with action-taken evidence. Request reopening if the problem remains unresolved.',
    icon: <CheckCircle2 className="h-5 w-5" />,
  },
];

const ESCALATION_OVERVIEW = [
  { level: 'Level 1', title: 'Ward Member', time: 'Configurable (e.g. 3 days)' },
  { level: 'Level 2', title: 'MPTC / GPTC Rep', time: 'Configurable (e.g. 5 days)' },
  { level: 'Level 3', title: 'MRO / VRO', time: 'Configurable (e.g. 7 days)' },
  { level: 'Level 4–5', title: 'Higher / District Authority', time: 'Admin-defined' },
];

export function HomePage() {
  const [stats, setStats] = useState<PublicPortalStats>({
    totalComplaints: 0,
    resolvedComplaints: 0,
    pendingComplaints: 0,
    underInvestigation: 0,
    escalatedComplaints: 0,
  });
  const [statsLoading, setStatsLoading] = useState(isFirebaseConfigured);

  useEffect(() => {
    if (!isFirebaseConfigured) return;
    fetchPublicStats()
      .then(setStats)
      .finally(() => setStatsLoading(false));
  }, []);

  return (
    <PublicLayout>
      {/* A. Hero Section */}
      <section className="relative overflow-hidden border-b border-navy-800 bg-navy-900 text-white">
        <div
          className="absolute inset-0 opacity-[0.06]"
          style={{
            backgroundImage:
              'radial-gradient(circle at 80% 20%, #FFFFFF 0%, transparent 45%), radial-gradient(circle at 15% 85%, #D97706 0%, transparent 40%)',
          }}
          aria-hidden="true"
        />
        <div className="container relative py-16 sm:py-22 lg:py-24">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-7 space-y-6">
              <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight leading-[1.12] text-white">
                Your Voice, Our Responsibility
              </h1>
              <p className="max-w-2xl text-base sm:text-lg leading-relaxed text-navy-100">
                A transparent public grievance management platform connecting citizens with
                responsible authorities through structured routing, live tracking, and automatic
                deadline-based escalation.
              </p>
              <div className="flex flex-col sm:flex-row gap-3 pt-1">
                <Button asChild size="lg" variant="saffron" className="text-sm sm:text-base font-semibold">
                  <Link to="/submit-complaint">
                    Register a Complaint
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
                <Button
                  asChild
                  size="lg"
                  variant="outline"
                  className="border-white/30 bg-white/10 text-white hover:bg-white hover:text-navy-900 text-sm sm:text-base"
                >
                  <Link to="/track">
                    <Search className="h-4 w-4" />
                    Track Your Complaint
                  </Link>
                </Button>
              </div>
              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-2 text-xs text-navy-200">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-civicgreen-500" />
                  Role-Based Access Control
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-4 w-4 text-saffron-500" />
                  Automated Escalation Engine
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Lock className="h-4 w-4 text-navy-200" />
                  Citizen Privacy Protected
                </span>
              </div>
            </div>

            {/* Structured Hierarchy Card */}
            <div className="lg:col-span-5">
              <div className="rounded-lg border border-white/15 bg-navy-950/60 p-5 sm:p-6 backdrop-blur-sm">
                <p className="text-xs font-semibold uppercase tracking-wider text-saffron-500">
                  Escalation Architecture
                </p>
                <h2 className="mt-1 text-lg font-semibold text-white">
                  Configurable Administrative Hierarchy
                </h2>
                <p className="mt-1 text-xs text-navy-200">
                  Unresolved complaints automatically escalate to the next configured authority
                  after each deadline expires.
                </p>
                <div className="mt-5 space-y-2.5">
                  {ESCALATION_OVERVIEW.map((step, i) => (
                    <div
                      key={step.level}
                      className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5 sm:gap-3 rounded-md border border-white/10 bg-white/5 px-3.5 py-2.5"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded bg-navy-600 text-xs font-bold text-white">
                          {i + 1}
                        </span>
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-white">{step.title}</p>
                          <p className="text-[11px] text-navy-200">{step.level}</p>
                        </div>
                      </div>
                      <span className="pl-10 sm:pl-0 text-[11px] font-medium text-navy-200 sm:whitespace-nowrap">
                        {step.time}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* E. Live Database Statistics Section */}
      <section className="border-b border-border bg-white py-10 sm:py-12">
        <div className="container">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-6">
            <div>
              <h2 className="text-xl sm:text-2xl font-bold text-navy-900">
                Live Grievance Statistics
              </h2>
              <p className="text-sm text-muted-foreground mt-0.5">
                {isFirebaseConfigured
                  ? 'Real-time totals aggregated directly from the connected Firestore database.'
                  : 'Connect Firebase (.env) to display live database totals. Showing zero until connected.'}
              </p>
            </div>
            <Link
              to="/track"
              className="text-sm font-medium text-navy-600 hover:text-navy-900 inline-flex items-center gap-1"
            >
              Track a reference number
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              label="Total Complaints"
              value={stats.totalComplaints.toLocaleString()}
              icon={<FilePlus2 className="h-5 w-5" />}
              tone="navy"
              loading={statsLoading}
              helperText="Recorded in database"
            />
            <StatCard
              label="Resolved Complaints"
              value={stats.resolvedComplaints.toLocaleString()}
              icon={<CheckCircle2 className="h-5 w-5" />}
              tone="green"
              loading={statsLoading}
              helperText="Resolved or closed"
            />
            <StatCard
              label="Pending Complaints"
              value={stats.pendingComplaints.toLocaleString()}
              icon={<Clock className="h-5 w-5" />}
              tone="saffron"
              loading={statsLoading}
              helperText="Awaiting resolution"
            />
            <StatCard
              label="Under Investigation"
              value={stats.underInvestigation.toLocaleString()}
              icon={<Search className="h-5 w-5" />}
              tone="blue"
              loading={statsLoading}
              helperText="Received / In Progress"
            />
          </div>
        </div>
      </section>

      {/* B. How It Works */}
      <section className="py-14 sm:py-16 bg-background">
        <div className="container">
          <div className="max-w-2xl mb-10">
            <h2 className="text-2xl sm:text-3xl font-bold text-navy-900">How It Works</h2>
            <p className="mt-2 text-sm sm:text-base text-muted-foreground">
              A four-step accountable workflow designed to ensure every grievance receives timely
              attention and documented resolution.
            </p>
          </div>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {HOW_IT_WORKS_STEPS.map((step) => (
              <Card key={step.number} className="bg-white border-border/90">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex h-10 w-10 items-center justify-center rounded-md bg-navy-50 text-navy-700">
                      {step.icon}
                    </div>
                    <span className="text-2xl font-bold text-navy-200 tabular-nums">
                      {step.number}
                    </span>
                  </div>
                  <h3 className="text-base font-semibold text-navy-900">{step.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    {step.description}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* C. Complaint Categories */}
      <section className="py-14 sm:py-16 bg-white border-y border-border">
        <div className="container">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div className="max-w-2xl">
              <h2 className="text-2xl sm:text-3xl font-bold text-navy-900">
                Public Service Complaint Categories
              </h2>
              <p className="mt-2 text-sm sm:text-base text-muted-foreground">
                Administrators can configure departments, categories, and custom escalation paths
                from the database.
              </p>
            </div>
            <Button asChild variant="outline">
              <Link to="/services">View All Services</Link>
            </Button>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {PUBLIC_SERVICE_CATEGORIES.slice(0, 8).map((cat) => (
              <Link
                key={cat.key}
                to="/submit-complaint"
                className="group rounded-lg border border-border bg-white p-5 transition-all hover:border-navy-300 hover:shadow-elevated"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-md bg-navy-50 text-navy-700 group-hover:bg-navy-900 group-hover:text-white transition-colors">
                  <CategoryIcon iconKey={cat.icon} className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-sm font-semibold text-navy-900">{cat.name}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                  {cat.description}
                </p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* D. Transparency Section */}
      <section className="py-14 sm:py-16 bg-background">
        <div className="container">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-5">
              <h2 className="text-2xl sm:text-3xl font-bold text-navy-900">
                Built for Transparency &amp; Accountability
              </h2>
              <p className="mt-3 text-sm sm:text-base leading-relaxed text-muted-foreground">
                Citizens deserve visibility into what happens after submitting a grievance. Civic AI
                preserves an immutable history of every assignment, remark, escalation, and
                resolution action while protecting personal information.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Button asChild>
                  <Link to="/track">Track a Complaint</Link>
                </Button>
                <Button asChild variant="outline">
                  <Link to="/register">Create Citizen Account</Link>
                </Button>
              </div>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Card>
                <CardContent className="p-5 space-y-2">
                  <Eye className="h-5 w-5 text-navy-600" />
                  <h3 className="text-sm font-semibold text-navy-900">Unique Reference Tracking</h3>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    Every submission generates a unique server-assigned ID (e.g.{' '}
                    <code className="font-mono text-navy-800">GRV-2026-000001</code>) for public
                    status tracking without exposing private citizen details.
                  </p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-5 space-y-2">
                  <Clock className="h-5 w-5 text-saffron-600" />
                  <h3 className="text-sm font-semibold text-navy-900">Zero Silent Delays</h3>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    Scheduled Cloud Functions monitor deadlines continuously and escalate overdue
                    grievances automatically with duplicate-prevention safeguards.
                  </p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-5 space-y-2">
                  <Bell className="h-5 w-5 text-civicgreen-600" />
                  <h3 className="text-sm font-semibold text-navy-900">Real-Time Notifications</h3>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    Citizens and officers receive in-app alerts (plus optional browser push via
                    FCM) on assignment, acknowledgement, escalation, and resolution.
                  </p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-5 space-y-2">
                  <Lock className="h-5 w-5 text-navy-700" />
                  <h3 className="text-sm font-semibold text-navy-900">Strict Data Isolation</h3>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    Firestore and Storage security rules isolate citizen records, restrict officer
                    views to assigned jurisdictions, and keep audit logs immutable.
                  </p>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
