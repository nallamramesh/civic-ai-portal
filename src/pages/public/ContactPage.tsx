import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Mail, Phone, Clock, CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';
import { PublicLayout } from '@/components/layout/PublicLayout';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input, Label, Textarea } from '@/components/ui/form-controls';
import { contactFormSchema } from '@/lib/validators';
import { submitContactMessage } from '@/services/complaintService';
import { isFirebaseConfigured, PORTAL_SUPPORT_EMAIL, PORTAL_SUPPORT_PHONE } from '@/lib/firebase';
import { extractErrorMessage } from '@/lib/utils';
import type { z } from 'zod';

type ContactValues = z.infer<typeof contactFormSchema>;

export function ContactPage() {
  const [submitted, setSubmitted] = useState(false);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ContactValues>({ resolver: zodResolver(contactFormSchema) });

  const onSubmit = async (values: ContactValues) => {
    if (!isFirebaseConfigured) {
      toast.error('Firebase is not configured yet. Configure .env to send messages.');
      return;
    }
    try {
      await submitContactMessage(values);
      setSubmitted(true);
      reset();
      toast.success('Your inquiry has been recorded.');
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  return (
    <PublicLayout>
      <section className="bg-navy-900 text-white py-12">
        <div className="container max-w-5xl">
          <h1 className="font-display text-3xl sm:text-4xl font-bold">Contact &amp; Support</h1>
          <p className="mt-2 text-navy-100 text-sm sm:text-base">
            Reach out for technical assistance with the Civic AI portal or administrative onboarding.
          </p>
        </div>
      </section>

      <section className="container max-w-5xl py-12 grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-5 space-y-4">
          <Card>
            <CardContent className="p-5 flex items-start gap-3">
              <Mail className="h-5 w-5 text-navy-700 mt-0.5 shrink-0" />
              <div>
                <h3 className="text-sm font-semibold text-navy-900">Support Email</h3>
                <p className="text-sm text-muted-foreground mt-0.5">{PORTAL_SUPPORT_EMAIL}</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-5 flex items-start gap-3">
              <Phone className="h-5 w-5 text-navy-700 mt-0.5 shrink-0" />
              <div>
                <h3 className="text-sm font-semibold text-navy-900">Helpline</h3>
                <p className="text-sm text-muted-foreground mt-0.5">{PORTAL_SUPPORT_PHONE}</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-5 flex items-start gap-3">
              <Clock className="h-5 w-5 text-navy-700 mt-0.5 shrink-0" />
              <div>
                <h3 className="text-sm font-semibold text-navy-900">Support Hours</h3>
                <p className="text-sm text-muted-foreground mt-0.5">
                  Monday – Saturday, 09:30 AM to 05:30 PM IST (Portal available 24×7)
                </p>
              </div>
            </CardContent>
          </Card>
        </div>

        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle>Send an Inquiry</CardTitle>
            <CardDescription>
              Messages are saved directly to Firestore for review by portal administrators.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {submitted ? (
              <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-6 text-center space-y-2">
                <CheckCircle2 className="h-8 w-8 text-emerald-600 mx-auto" />
                <h3 className="font-semibold text-navy-900">Message Submitted</h3>
                <p className="text-sm text-slate-700">
                  Thank you for contacting us. An administrator will review your inquiry.
                </p>
                <Button variant="outline" size="sm" onClick={() => setSubmitted(false)} className="mt-2">
                  Send Another Message
                </Button>
              </div>
            ) : (
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="contact-name">Full Name</Label>
                    <Input id="contact-name" {...register('name')} placeholder="Your name" />
                    {errors.name && <p className="text-xs text-destructive">{errors.name.message}</p>}
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="contact-email">Email Address</Label>
                    <Input id="contact-email" type="email" {...register('email')} placeholder="you@example.com" />
                    {errors.email && <p className="text-xs text-destructive">{errors.email.message}</p>}
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="contact-subject">Subject</Label>
                  <Input id="contact-subject" {...register('subject')} placeholder="How can we assist you?" />
                  {errors.subject && <p className="text-xs text-destructive">{errors.subject.message}</p>}
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="contact-message">Message</Label>
                  <Textarea id="contact-message" rows={5} {...register('message')} placeholder="Describe your query…" />
                  {errors.message && <p className="text-xs text-destructive">{errors.message.message}</p>}
                </div>
                <Button type="submit" disabled={isSubmitting}>
                  {isSubmitting ? 'Sending…' : 'Send Message'}
                </Button>
              </form>
            )}
          </CardContent>
        </Card>
      </section>
    </PublicLayout>
  );
}
