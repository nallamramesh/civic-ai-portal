import { Navigate, Link } from 'react-router-dom';
import { FilePlus2, ShieldCheck } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { PublicLayout } from '@/components/layout/PublicLayout';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

export function SubmitComplaintPublicPage() {
  const { profile, loading } = useAuth();

  if (!loading && profile?.role === 'citizen') {
    return <Navigate to="/citizen/submit" replace />;
  }

  return (
    <PublicLayout>
      <div className="container max-w-2xl py-14 sm:py-20">
        <Card className="shadow-elevated">
          <CardContent className="p-8 text-center space-y-5">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-navy-50 text-navy-800">
              <FilePlus2 className="h-7 w-7" />
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-navy-900">
              Sign In to Submit a Grievance
            </h1>
            <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
              To protect citizen privacy, prevent spam submissions, and ensure you receive live
              status updates and automated escalation alerts, complaints are submitted through your
              verified Citizen account.
            </p>
            <div className="flex flex-col sm:flex-row justify-center gap-3 pt-2">
              <Button asChild size="lg">
                <Link to="/login">Citizen Login</Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link to="/register">Register New Account</Link>
              </Button>
            </div>
            <p className="text-xs text-muted-foreground inline-flex items-center gap-1.5 pt-2">
              <ShieldCheck className="h-4 w-4 text-civicgreen-600" />
              Every submission generates a unique GRV-YYYY-NNNNNN tracking ID.
            </p>
          </CardContent>
        </Card>
      </div>
    </PublicLayout>
  );
}
