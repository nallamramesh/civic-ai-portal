import type { ReactNode } from 'react';
import {
  BarChart3,
  Bell,
  Building2,
  FileText,
  GitBranch,
  LayoutDashboard,
  MapPin,
  Shield,
  Users,
} from 'lucide-react';
import { DashboardLayout, type SidebarNavItem } from '@/components/layout/DashboardLayout';
import { useAuth } from '@/contexts/AuthContext';

const ADMIN_NAV: SidebarNavItem[] = [
  { to: '/admin', label: 'Overview', icon: <LayoutDashboard className="h-4 w-4" />, end: true },
  { to: '/admin/complaints', label: 'All Complaints', icon: <FileText className="h-4 w-4" /> },
  { to: '/admin/employees', label: 'Employees', icon: <Users className="h-4 w-4" /> },
  { to: '/admin/geography', label: 'Geography Hierarchy', icon: <MapPin className="h-4 w-4" /> },
  { to: '/admin/categories', label: 'Departments & Categories', icon: <Building2 className="h-4 w-4" /> },
  { to: '/admin/escalation', label: 'Escalation Policies', icon: <GitBranch className="h-4 w-4" /> },
  { to: '/admin/analytics', label: 'Analytics & Reports', icon: <BarChart3 className="h-4 w-4" /> },
  { to: '/admin/notifications', label: 'Notifications', icon: <Bell className="h-4 w-4" /> },
];

export function AdminShell({ children }: { children: ReactNode }) {
  const { profile } = useAuth();
  const items =
    profile?.role === 'super_admin'
      ? [
          ...ADMIN_NAV,
          { to: '/super-admin', label: 'Super Admin Console', icon: <Shield className="h-4 w-4" /> },
        ]
      : ADMIN_NAV;

  return (
    <DashboardLayout
      portalTitle="Administrator Console"
      navItems={items}
      notificationsPath="/admin/notifications"
    >
      {children}
    </DashboardLayout>
  );
}
