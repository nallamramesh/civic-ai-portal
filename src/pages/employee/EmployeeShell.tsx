import type { ReactNode } from 'react';
import { Bell, FileText, LayoutDashboard, User } from 'lucide-react';
import { DashboardLayout, type SidebarNavItem } from '@/components/layout/DashboardLayout';

const EMPLOYEE_NAV: SidebarNavItem[] = [
  { to: '/employee', label: 'Overview', icon: <LayoutDashboard className="h-4 w-4" />, end: true },
  { to: '/employee/complaints', label: 'Assigned Complaints', icon: <FileText className="h-4 w-4" /> },
  { to: '/employee/notifications', label: 'Notifications', icon: <Bell className="h-4 w-4" /> },
  { to: '/employee/profile', label: 'Profile', icon: <User className="h-4 w-4" /> },
];

export function EmployeeShell({ children }: { children: ReactNode }) {
  return (
    <DashboardLayout
      portalTitle="Government Employee Portal"
      navItems={EMPLOYEE_NAV}
      notificationsPath="/employee/notifications"
    >
      {children}
    </DashboardLayout>
  );
}
