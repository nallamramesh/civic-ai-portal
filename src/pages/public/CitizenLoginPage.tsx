import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { LogIn, ShieldCheck, AlertCircle } from 'lucide-react';
import { toast } from 'sonner';
import { PublicLayout } from '@/components/layout/PublicLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input, Label } from '@/components/ui/form-controls';
import { loginSchema } from '@/lib/validators';
import { loginWithEmail, logoutUser } from '@/services/authService';
import { isFirebaseConfigured } from '@/lib/firebase';
import { extractErrorMessage, getDashboardPathForRole } from '@/lib/utils';
import type { z } from 'zod';

type LoginValues = z.infer<typeof loginSchema>;

export function CitizenLoginPage() {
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
      setError('Firebase is not configured. Add your project credentials to .env to enable sign-in.');
      return;
    }
    try {
      const profile = await loginWithEmail(values.email, values.password);
      if (profile.role !== 'citizen') {
        await logoutUser();
        setError('This login page is for Citizens. Please use the Employee / Admin Login portal.');
        return;
      }
      toast.success(`Welcome back, ${profile.fullName}`);
      navigate(getDashboardPathForRole(profile.role));
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  return (
    <PublicLayout>
      <div className="container flex items-center justify-center py-12 sm:py-16">
        <Card className="w-full max-w-md shadow-elevated">
          <CardHeader className="space-y-1.5 text-center border-b border-border pb-5">
            <div className="mx-auto mb-1 flex h-11 w-11 items-center justify-center rounded-full bg-navy-50 text-navy-800">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <CardTitle className="text-2xl">Citizen Login</CardTitle>
            <CardDescription>
              Sign in to submit grievances, track progress, and manage notifications.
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
                <Label htmlFor="citizen-email">Email Address</Label>
                <Input
                  id="citizen-email"
                  type="email"
                  autoComplete="email"
                  placeholder="name@example.com"
                  {...register('email')}
                />
                {errors.email && <p className="text-xs text-destructive">{errors.email.message}</p>}
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label htmlFor="citizen-password">Password</Label>
                  <Link
                    to="/forgot-password"
                    className="text-xs font-medium text-navy-600 hover:underline"
                  >
                    Forgot password?
                  </Link>
                </div>
                <Input
                  id="citizen-password"
                  type="password"
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  {...register('password')}
                />
                {errors.password && <p className="text-xs text-destructive">{errors.password.message}</p>}
              </div>

              <Button type="submit" className="w-full" disabled={isSubmitting}>
                <LogIn className="h-4 w-4" />
                {isSubmitting ? 'Signing in…' : 'Sign In'}
              </Button>
            </form>

            <div className="mt-6 space-y-2 border-t border-border pt-4 text-center text-sm">
              <p className="text-muted-foreground">
                New citizen?{' '}
                <Link to="/register" className="font-semibold text-navy-700 hover:underline">
                  Create an account
                </Link>
              </p>
              <p className="text-xs text-muted-foreground">
                Government officer or administrator?{' '}
                <Link to="/employee/login" className="font-medium text-navy-600 hover:underline">
                  Employee Login
                </Link>
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </PublicLayout>
  );
}
