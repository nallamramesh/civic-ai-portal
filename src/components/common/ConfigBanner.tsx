import { AlertTriangle, X } from 'lucide-react';
import { useState } from 'react';
import { isFirebaseConfigured, missingFirebaseEnvKeys } from '@/lib/firebase';

export function ConfigBanner() {
  const [dismissed, setDismissed] = useState(false);

  if (isFirebaseConfigured || dismissed) return null;

  return (
    <div
      role="alert"
      className="border-b border-saffron-200 bg-saffron-50 px-4 py-2.5 text-xs sm:text-sm text-navy-900"
    >
      <div className="container flex items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-saffron-700" />
          <p className="leading-relaxed">
            <strong className="font-semibold">Firebase configuration required:</strong> Live
            authentication, Firestore database, Storage uploads, and Cloud Functions are disabled
            until environment variables are added to <code className="rounded bg-white px-1 py-0.5 text-xs border border-saffron-200">.env</code>{' '}
            (missing: <code className="text-xs">{missingFirebaseEnvKeys.slice(0, 3).join(', ')}{missingFirebaseEnvKeys.length > 3 ? ` +${missingFirebaseEnvKeys.length - 3} more` : ''}</code>).
            No fabricated data is displayed. See <code className="rounded bg-white px-1 py-0.5 text-xs border border-saffron-200">DEPLOYMENT.md</code> for setup steps.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setDismissed(true)}
          className="rounded p-1 text-navy-700 hover:bg-saffron-100"
          aria-label="Dismiss configuration notice"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
