import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { CheckCircle2, Mail } from 'lucide-react';
import { toast } from 'sonner';
import { PublicLayout } from '@/components/layout/PublicLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input, Label } from '@/components/ui/form-controls';
import { forgotPasswordSchema } from '@/lib/validators';
import { sendResetEmail } from '@/services/authService';
import { isFirebaseConfigured } from '@/lib/firebase';
import { extractErrorMessage } from '@/lib/utils';
import type { z } from 'zod';

type ForgotValues = z.infer<typeof forgotPasswordSchema>;

export function ForgotPasswordPage() {
  const [sent, setSent] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotValues>({ resolver: zodResolver(forgotPasswordSchema) });

  const onSubmit = async (values: ForgotValues) => {
    if (!isFirebaseConfigured) {
      toast.error('Firebase is not configured yet.');
      return;
    }
    try {
      await sendResetEmail(values.email);
      setSent(true);
      toast.success('Password reset email dispatched.');
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  return (
    <PublicLayout>
      <div className="container flex items-center justify-center py-14">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <CardTitle className="text-2xl">Reset Password</CardTitle>
            <CardDescription>
              Enter your registered email address to receive a Firebase password reset link.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-6">
            {sent ? (
              <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-5 text-center space-y-2">
                <CheckCircle2 className="h-8 w-8 text-emerald-600 mx-auto" />
                <p className="text-sm font-medium text-emerald-900">
                  Reset instructions sent. Please check your inbox and spam folder.
                </p>
                <Button asChild variant="outline" size="sm" className="mt-2">
                  <Link to="/login">Back to Login</Link>
                </Button>
              </div>
            ) : (
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="reset-email">Email Address</Label>
                  <Input id="reset-email" type="email" {...register('email')} placeholder="you@example.com" />
                  {errors.email && <p className="text-xs text-destructive">{errors.email.message}</p>}
                </div>
                <Button type="submit" className="w-full" disabled={isSubmitting}>
                  <Mail className="h-4 w-4" />
                  {isSubmitting ? 'Sending…' : 'Send Reset Link'}
                </Button>
                <p className="text-center text-xs text-muted-foreground">
                  <Link to="/login" className="font-medium text-navy-700 hover:underline">
                    Return to Citizen Login
                  </Link>
                </p>
              </form>
            )}
          </CardContent>
        </Card>
      </div>
    </PublicLayout>
  );
}
