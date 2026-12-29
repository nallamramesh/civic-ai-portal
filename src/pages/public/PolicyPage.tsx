import { PublicLayout } from '@/components/layout/PublicLayout';
import { INDEPENDENT_DISCLAIMER } from '@/lib/constants';

interface PolicyPageProps {
  variant: 'privacy' | 'terms' | 'help';
}

export function PolicyPage({ variant }: PolicyPageProps) {
  const content = {
    privacy: {
      title: 'Privacy Policy',
      sections: [
        {
          h: 'Data Collection',
          p: 'Civic AI collects only the information necessary to register accounts, route public grievances to the appropriate jurisdiction, and notify citizens about status updates (name, mobile number, email, residential location, and submitted complaint records).',
        },
        {
          h: 'Data Isolation & Public Tracking',
          p: 'Public tracking by reference number never exposes citizen email addresses, phone numbers, residential addresses, UIDs, or internal administrative remarks. Firestore Security Rules isolate citizen records so only the owner and authorized personnel can view full details.',
        },
        {
          h: 'Uploaded Files',
          p: 'Supporting photographs and documents are restricted by type (JPG, PNG, WebP, PDF) and size limits and stored securely in Firebase Storage with rule-enforced access control.',
        },
      ],
    },
    terms: {
      title: 'Terms and Conditions',
      sections: [
        {
          h: 'Independent Platform Notice',
          p: INDEPENDENT_DISCLAIMER,
        },
        {
          h: 'Accurate Reporting',
          p: 'Users agree to submit truthful grievances relating to genuine public service issues and refrain from uploading unlawful, abusive, or misleading content.',
        },
        {
          h: 'Auditability & Escalation',
          p: 'All status updates, officer remarks, and automated escalation records are stored as append-only historical logs to ensure accountability and cannot be deleted by officers.',
        },
      ],
    },
    help: {
      title: 'Help and Support',
      sections: [
        {
          h: 'How do I submit a complaint?',
          p: 'Create a citizen account using your district, mandal, village, and ward. Then navigate to Submit Complaint, fill in the issue details, attach optional photos or PDFs, and receive your unique GRV-YYYY-NNNNNN reference number.',
        },
        {
          h: 'What happens if an officer does not act on time?',
          p: 'Civic AI runs scheduled automatic escalation checks. When a complaint remains unresolved past its configured deadline, it automatically escalates to the next authority level and notifies both officers and the citizen.',
        },
        {
          h: 'Can I reopen a resolved complaint?',
          p: 'Yes. If an issue marked Resolved or Closed is not actually fixed on the ground, open the complaint in your Citizen Dashboard and submit a reopen request with a clear explanation.',
        },
      ],
    },
  }[variant];

  return (
    <PublicLayout>
      <section className="bg-navy-900 text-white py-12">
        <div className="container max-w-4xl">
          <h1 className="font-display text-3xl font-bold">{content.title}</h1>
        </div>
      </section>
      <section className="container max-w-4xl py-12 space-y-6">
        {content.sections.map((s) => (
          <div key={s.h} className="rounded-lg border border-border bg-white p-6 space-y-2">
            <h2 className="text-lg font-semibold text-navy-900">{s.h}</h2>
            <p className="text-sm leading-relaxed text-slate-700">{s.p}</p>
          </div>
        ))}
      </section>
    </PublicLayout>
  );
}
