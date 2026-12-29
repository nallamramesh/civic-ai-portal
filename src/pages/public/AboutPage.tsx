import { ShieldCheck, Scale, Clock, Users } from 'lucide-react';
import { PublicLayout } from '@/components/layout/PublicLayout';
import { Card, CardContent } from '@/components/ui/card';
import { INDEPENDENT_DISCLAIMER } from '@/lib/constants';

export function AboutPage() {
  return (
    <PublicLayout>
      <section className="bg-navy-900 text-white py-12 sm:py-16">
        <div className="container max-w-4xl">
          <h1 className="font-display text-3xl sm:text-4xl font-bold">About Civic AI</h1>
          <p className="mt-3 text-base sm:text-lg text-navy-100 leading-relaxed">
            An independent, transparent public grievance redressal management system engineered for
            accountable service delivery and measurable resolution timelines.
          </p>
        </div>
      </section>

      <section className="container py-12 max-w-4xl space-y-8">
        <div className="rounded-lg border border-saffron-200 bg-saffron-50 p-5 text-sm text-navy-900 leading-relaxed">
          <strong className="font-semibold">Independent Platform Notice:</strong>{' '}
          {INDEPENDENT_DISCLAIMER}
        </div>

        <div className="space-y-4 text-slate-700 text-sm sm:text-base leading-relaxed">
          <h2 className="text-xl font-bold text-navy-900">Our Objective</h2>
          <p>
            Public grievances such as drinking water disruptions, damaged roads, drainage blockages,
            streetlight outages, and revenue delays often stall without clear ownership or visible
            timelines. Civic AI provides a structured digital workflow that connects citizens with
            the designated officer for their exact geographic jurisdiction.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {[
            {
              icon: <Users className="h-5 w-5 text-navy-700" />,
              title: 'Citizen-First Accessibility',
              desc: 'Simple mobile-friendly submission forms with attachment uploads and real-time complaint tracking.',
            },
            {
              icon: <Clock className="h-5 w-5 text-saffron-600" />,
              title: 'Automated Escalation',
              desc: 'Configurable SLA deadlines ensure overdue unresolved issues move automatically to higher authorities.',
            },
            {
              icon: <Scale className="h-5 w-5 text-civicgreen-600" />,
              title: 'Documented Accountability',
              desc: 'Every status change requires remarks, rejections require clear reasons, and history cannot be deleted.',
            },
            {
              icon: <ShieldCheck className="h-5 w-5 text-navy-700" />,
              title: 'Security by Architecture',
              desc: 'Role-based access control, Firebase Authentication, server-side Cloud Functions, and strict security rules.',
            },
          ].map((item) => (
            <Card key={item.title}>
              <CardContent className="p-5 space-y-2">
                {item.icon}
                <h3 className="text-base font-semibold text-navy-900">{item.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{item.desc}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>
    </PublicLayout>
  );
}
