import { useEffect, useState, type ReactNode } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Bell, LogOut, Menu, X } from 'lucide-react';
import { BrandLogo } from '@/components/common/BrandLogo';
import { ConfigBanner } from '@/components/common/ConfigBanner';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/AuthContext';
import { subscribeToNotifications } from '@/services/notificationService';
import { cn, getInitials, getRoleLabel } from '@/lib/utils';
import { toast } from 'sonner';

export interface SidebarNavItem {
  to: string;
  label: string;
  icon: ReactNode;
  end?: boolean;
}

interface DashboardLayoutProps {
  portalTitle: string;
  navItems: SidebarNavItem[];
  notificationsPath?: string;
  children: ReactNode;
}

export function DashboardLayout({
  portalTitle,
  navItems,
  notificationsPath,
  children,
}: DashboardLayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const { profile, signOut } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!profile?.uid) return;
    const unsub = subscribeToNotifications(profile.uid, (items) => {
      setUnreadCount(items.filter((n) => !n.read).length);
    });
    return () => unsub();
  }, [profile?.uid]);

  const handleLogout = async () => {
    try {
      await signOut();
      toast.success('You have been signed out.');
      navigate('/');
    } catch {
      toast.error('Failed to sign out. Please try again.');
    }
  };

  const sidebarContent = (
    <div className="flex h-full flex-col bg-navy-900 text-navy-100">
      <div className="flex h-16 items-center justify-between px-4 border-b border-navy-800">
        <Link to="/" onClick={() => setSidebarOpen(false)}>
          <BrandLogo inverted compact />
        </Link>
        <button
          type="button"
          className="lg:hidden rounded p-1.5 text-navy-200 hover:bg-navy-800 hover:text-white"
          onClick={() => setSidebarOpen(false)}
          aria-label="Close sidebar"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="px-4 py-3 border-b border-navy-800 bg-navy-950/40">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-saffron-500">
          {portalTitle}
        </p>
        <p className="mt-0.5 text-xs text-navy-200 truncate">
          {profile?.designationName || getRoleLabel(profile?.role)}
        </p>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1" aria-label="Dashboard navigation">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={() => setSidebarOpen(false)}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition-colors',
                isActive
                  ? 'bg-navy-600 text-white shadow-sm'
                  : 'text-navy-100/85 hover:bg-navy-800 hover:text-white'
              )
            }
          >
            <span className="shrink-0 opacity-90">{item.icon}</span>
            <span className="truncate">{item.label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="border-t border-navy-800 p-3">
        <div className="mb-3 flex items-center gap-2.5 rounded-md bg-navy-800/70 px-3 py-2">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-saffron-600 text-xs font-bold text-white">
            {getInitials(profile?.fullName)}
          </div>
          <div className="min-w-0">
            <p className="text-sm font-medium text-white truncate">{profile?.fullName || 'User'}</p>
            <p className="text-[11px] text-navy-200 truncate">{profile?.email || ''}</p>
          </div>
        </div>
        <Button
          variant="ghost"
          className="w-full justify-start text-navy-100 hover:bg-navy-800 hover:text-white"
          onClick={handleLogout}
        >
          <LogOut className="h-4 w-4" />
          Logout
        </Button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-background">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:flex lg:w-64 lg:flex-col z-30">
        {sidebarContent}
      </aside>

      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-navy-950/60"
            onClick={() => setSidebarOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 flex w-72 max-w-[82vw] flex-col">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex flex-1 flex-col lg:pl-64 min-w-0">
        <div className="tricolor-rule" aria-hidden="true" />
        <ConfigBanner />

        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-border bg-white px-4 sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              className="lg:hidden rounded-md border border-border p-2 text-navy-900 hover:bg-muted"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-navy-900 truncate">{portalTitle}</p>
              {profile?.districtName && (
                <p className="hidden sm:block text-xs text-muted-foreground truncate">
                  {[profile.wardName, profile.villageName, profile.mandalName, profile.districtName]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {notificationsPath && (
              <Button asChild variant="outline" size="icon" className="relative" aria-label="Notifications">
                <Link to={notificationsPath}>
                  <Bell className="h-4 w-4" />
                  {unreadCount > 0 && (
                    <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-saffron-600 px-1 text-[10px] font-bold text-white">
                      {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                  )}
                </Link>
              </Button>
            )}
            <Button variant="ghost" size="sm" onClick={handleLogout} className="hidden sm:inline-flex">
              <LogOut className="h-4 w-4" />
              Logout
            </Button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto min-w-0">
          {children}
        </main>
      </div>
    </div>
  );
}
