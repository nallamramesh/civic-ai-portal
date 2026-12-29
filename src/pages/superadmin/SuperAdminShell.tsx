import type { ReactNode } from 'react';
import {
  LayoutDashboard,
  Lock,
  ScrollText,
  Settings,
  Shield,
  Users,
} from 'lucide-react';
import { DashboardLayout, type SidebarNavItem } from '@/components/layout/DashboardLayout';

const SUPER_ADMIN_NAV: SidebarNavItem[] = [
  { to: '/super-admin', label: 'System Overview', icon: <LayoutDashboard className="h-4 w-4" />, end: true },
  { to: '/super-admin/admins', label: 'Administrators', icon: <Users className="h-4 w-4" /> },
  { to: '/super-admin/permissions', label: 'Role Permissions', icon: <Lock className="h-4 w-4" /> },
  { to: '/super-admin/audit-logs', label: 'Audit Logs', icon: <ScrollText className="h-4 w-4" /> },
  { to: '/super-admin/settings', label: 'System Settings', icon: <Settings className="h-4 w-4" /> },
  { to: '/admin', label: 'Admin Operations', icon: <Shield className="h-4 w-4" /> },
];

export function SuperAdminShell({ children }: { children: ReactNode }) {
  return (
    <DashboardLayout
      portalTitle="Super Administrator Console"
      navItems={SUPER_ADMIN_NAV}
    >
      {children}
    </DashboardLayout>
  );
}
