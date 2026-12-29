import type { ReactNode } from 'react';
import { Bell, FilePlus2, FileText, LayoutDashboard, Search, User } from 'lucide-react';
import { DashboardLayout, type SidebarNavItem } from '@/components/layout/DashboardLayout';

const CITIZEN_NAV: SidebarNavItem[] = [
  { to: '/citizen', label: 'Overview', icon: <LayoutDashboard className="h-4 w-4" />, end: true },
  { to: '/citizen/submit', label: 'Submit Complaint', icon: <FilePlus2 className="h-4 w-4" /> },
  { to: '/citizen/complaints', label: 'My Complaints', icon: <FileText className="h-4 w-4" /> },
  { to: '/citizen/track', label: 'Track Complaint', icon: <Search className="h-4 w-4" /> },
  { to: '/citizen/notifications', label: 'Notifications', icon: <Bell className="h-4 w-4" /> },
  { to: '/citizen/profile', label: 'Profile', icon: <User className="h-4 w-4" /> },
];

export function CitizenShell({ children }: { children: ReactNode }) {
  return (
    <DashboardLayout
      portalTitle="Citizen Portal"
      navItems={CITIZEN_NAV}
      notificationsPath="/citizen/notifications"
    >
      {children}
    </DashboardLayout>
  );
}
