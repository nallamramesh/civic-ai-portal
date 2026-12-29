import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, Building2, Lock } from 'lucide-react';
import { toast } from 'sonner';
import { PublicLayout } from '@/components/layout/PublicLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input, Label } from '@/components/ui/form-controls';
import { loginSchema } from '@/lib/validators';
import { loginWithEmail, logoutUser } from '@/services/authService';
import { isFirebaseConfigured } from '@/lib/firebase';
import { extractErrorMessage, getDashboardPathForRole, getRoleLabel } from '@/lib/utils';
import type { z } from 'zod';

type LoginValues = z.infer<typeof loginSchema>;

export function EmployeeLoginPage() {
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({ resolver: zodResolver(loginSchema) });

  const onSubmit = async (values: LoginValues) => {
    setError(null);
    if (!isFirebaseConfigured) {
      setError('Firebase is not configured. Add credentials to .env to enable staff sign-in.');
      return;
    }
    try {
      const profile = await loginWithEmail(values.email, values.password);
      if (profile.role === 'citizen') {
        await logoutUser();
        setError('Citizen accounts cannot access the official portal. Please use Citizen Login.');
        return;
      }
      toast.success(`Signed in as ${getRoleLabel(profile.role)}`);
      navigate(getDashboardPathForRole(profile.role));
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  return (
    <PublicLayout>
      <div className="container flex items-center justify-center py-12 sm:py-16">
        <Card className="w-full max-w-md shadow-elevated border-navy-200">
          <CardHeader className="space-y-1.5 text-center border-b border-border bg-navy-50/50 pb-5 rounded-t-lg">
            <div className="mx-auto mb-1 flex h-11 w-11 items-center justify-center rounded-full bg-navy-900 text-white">
              <Building2 className="h-5 w-5" />
            </div>
            <CardTitle className="text-2xl">Official Portal Login</CardTitle>
            <CardDescription>
              Authorized access for Government Employees, Administrators, and Super Administrators.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-6">
            {error && (
              <div className="mb-4 flex items-start gap-2 rounded-md border border-red-200 bg-red-50 p-3 text-xs text-red-800">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-red-600" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="emp-email">Official Email Address</Label>
                <Input
                  id="emp-email"
                  type="email"
                  autoComplete="email"
                  placeholder="officer@domain.org"
                  {...register('email')}
                />
                {errors.email && <p className="text-xs text-destructive">{errors.email.message}</p>}
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label htmlFor="emp-password">Password</Label>
                  <Link
                    to="/forgot-password"
                    className="text-xs font-medium text-navy-600 hover:underline"
                  >
                    Forgot password?
                  </Link>
                </div>
                <Input
                  id="emp-password"
                  type="password"
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  {...register('password')}
                />
                {errors.password && <p className="text-xs text-destructive">{errors.password.message}</p>}
              </div>

              <Button type="submit" className="w-full" disabled={isSubmitting}>
                <Lock className="h-4 w-4" />
                {isSubmitting ? 'Authenticating…' : 'Sign In to Official Portal'}
              </Button>
            </form>

            <div className="mt-6 rounded-md border border-border bg-muted/40 p-3 text-xs text-muted-foreground leading-relaxed">
              Employee and Administrator accounts are provisioned exclusively by authorized
              administrators. Self-registration is disabled for staff roles.
            </div>
            <p className="mt-4 text-center text-xs text-muted-foreground">
              Looking to file a grievance?{' '}
              <Link to="/login" className="font-medium text-navy-700 hover:underline">
                Citizen Login
              </Link>
            </p>
          </CardContent>
        </Card>
      </div>
    </PublicLayout>
  );
}
