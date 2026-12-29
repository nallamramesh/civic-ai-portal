import { Navigate, useLocation } from 'react-router-dom';
import type { ReactNode } from 'react';
import { ShieldAlert } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { EmptyState } from './EmptyState';
import { Button } from '@/components/ui/button';
import { getDashboardPathForRole, getRoleLabel } from '@/lib/utils';
import type { UserRole } from '@/types';
import { Link } from 'react-router-dom';

interface ProtectedRouteProps {
  allowedRoles: UserRole[];
  children: ReactNode;
}

export function ProtectedRoute({ allowedRoles, children }: ProtectedRouteProps) {
  const { firebaseUser, profile, loading, isConfigured } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-navy-200 border-t-navy-900" />
          <p className="text-sm text-muted-foreground">Verifying authorization…</p>
        </div>
      </div>
    );
  }

  if (!isConfigured) {
    const loginPath = allowedRoles.includes('citizen') ? '/login' : '/employee/login';
    return <Navigate to={loginPath} state={{ from: location }} replace />;
  }

  if (!firebaseUser || !profile) {
    const loginPath = allowedRoles.includes('citizen') ? '/login' : '/employee/login';
    return <Navigate to={loginPath} state={{ from: location }} replace />;
  }

  if (profile.accountStatus !== 'active') {
    return (
      <div className="flex min-h-screen items-center justify-center p-6 bg-background">
        <EmptyState
          icon={<ShieldAlert className="h-6 w-6 text-destructive" />}
          title="Account Restricted"
          description={`Your account status is "${profile.accountStatus}". Please contact a portal administrator to restore access.`}
          action={
            <Button asChild variant="outline">
              <Link to="/">Return to Home</Link>
            </Button>
          }
        />
      </div>
    );
  }

  if (!allowedRoles.includes(profile.role)) {
    return (
      <div className="flex min-h-screen items-center justify-center p-6 bg-background">
        <EmptyState
          icon={<ShieldAlert className="h-6 w-6 text-destructive" />}
          title="Access Denied"
          description={`You are signed in as ${getRoleLabel(profile.role)}. You do not have permission to access this portal section.`}
          action={
            <Button asChild>
              <Link to={getDashboardPathForRole(profile.role)}>Go to My Dashboard</Link>
            </Button>
          }
        />
      </div>
    );
  }

  return <>{children}</>;
}
