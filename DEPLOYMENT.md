# Deployment & Firebase Configuration Guide

This guide walks through connecting **Civic AI** to a real Firebase project, provisioning the first Super Administrator safely (no hardcoded credentials), deploying Cloud Functions and security rules, and publishing the frontend on Vercel.

---

## 1. Create a Firebase Project

1. Go to [Firebase Console](https://console.firebase.google.com/) and create a new project.
2. Enable **Authentication** → Sign-in method → **Email/Password**.
3. Create a **Cloud Firestore** database (choose region `asia-south1` or match `VITE_FIREBASE_FUNCTIONS_REGION`).
4. Enable **Firebase Storage**.
5. Upgrade to the **Blaze (pay-as-you-go)** plan to deploy Cloud Functions and scheduled Pub/Sub triggers (`autoEscalateOverdueComplaints`).

## 2. Obtain Web App Credentials

1. In Firebase Console → **Project Settings** → **General** → **Your apps** → Add **Web app (`</>`)**.
2. Copy the config values into `.env` (never commit `.env` to Git):

```env
VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=...
VITE_FIREBASE_PROJECT_ID=...
VITE_FIREBASE_STORAGE_BUCKET=...
VITE_FIREBASE_MESSAGING_SENDER_ID=...
VITE_FIREBASE_APP_ID=...
VITE_FIREBASE_FUNCTIONS_REGION=asia-south1
```

3. *(Optional Web Push)* Project Settings → **Cloud Messaging** → **Web Push certificates** → Generate key pair → set `VITE_FIREBASE_VAPID_KEY`.

## 3. Deploy Firestore Rules, Indexes, Storage Rules & Cloud Functions

```bash
npm install -g firebase-tools
firebase login
firebase use <YOUR_PROJECT_ID>

# Build Cloud Functions TypeScript
npm --prefix functions run build

# Deploy rules, indexes, and functions
firebase deploy --only firestore:rules,firestore:indexes,storage:rules,functions
```

> **Note:** Composite indexes in `firestore.indexes.json` may take 1–3 minutes to finish building in Firebase Console.

## 4. Bootstrap the First Super Administrator (No Hardcoded Credentials)

1. Generate a temporary service account key in Firebase Console → **Project Settings** → **Service accounts** → **Generate new private key**.
2. Keep the JSON file **outside** the repository (never commit it).
3. Run the bootstrap script once:

```bash
export GOOGLE_APPLICATION_CREDENTIALS=/path/to/serviceAccountKey.json
export SUPER_ADMIN_EMAIL=admin@yourdomain.org
export SUPER_ADMIN_PASSWORD="UseAStrongUniquePassword123!"
export SUPER_ADMIN_NAME="Primary Super Administrator"

node functions/scripts/bootstrap-super-admin.mjs
```

4. Delete the downloaded service account JSON file once done.
5. Sign in at `/employee/login` with your Super Administrator credentials.

## 5. Initial Data Configuration (Required Before Citizen Registration)

Inside the Admin Dashboard (`/admin`), configure the live database in this order:
1. **Geography Hierarchy** (`/admin/geography`): Districts → Mandals → Villages → Wards.
2. **Departments, Designations & Categories** (`/admin/categories`):
   - Designations (e.g., Level 1 `Ward Member` / ward, Level 2 `MPTC / GPTC Representative` / village, Level 3 `MRO / VRO` / mandal, Level 4–5 Higher / District Authorities).
   - Departments and Complaint Categories.
3. **Escalation Policies** (`/admin/escalation`): Create a default (or category-specific) escalation policy with deadline days (e.g., 3 → 5 → 7 days).
4. **Employees** (`/admin/employees`): Provision officer accounts mapped to designations and jurisdictions.

## 6. Push to GitHub & Deploy Frontend to Vercel

1. Confirm `.env` and any service account keys are ignored (`.gitignore` already blocks them).
2. Push your repository to GitHub.
3. In [Vercel](https://vercel.com/), click **Add New Project** and import your GitHub repository.
4. Framework Preset: **Vite** · Build Command: `npm run build` · Output Directory: `dist`.
5. Add all `VITE_*` variables from `.env.example` under **Project Settings → Environment Variables**.
6. Deploy. (`vercel.json` already configures SPA fallback rewrites and security headers.)
7. In Firebase Console → **Authentication → Settings → Authorized domains**, add your Vercel domain (`your-app.vercel.app`).

## 7. Local Emulator Testing (Optional)

```bash
# In .env set: VITE_USE_FIREBASE_EMULATORS=true
npm --prefix functions run build
firebase emulators:start
```

In a second terminal:
```bash
npm run dev
```

## 8. Verification Checklist Before Go-Live

- [ ] Citizen registration cascades District → Mandal → Village → Ward from Firestore.
- [ ] Unauthenticated users cannot read `users`, `complaints`, `escalations`, or `auditLogs`.
- [ ] Citizen A cannot read Citizen B's complaints.
- [ ] Officer A cannot update complaints outside their jurisdiction.
- [ ] Submitting a complaint generates a unique `GRV-YYYY-NNNNNN` ID and notifies both citizen and officer.
- [ ] Updating a complaint to `Rejected` requires a rejection reason.
- [ ] Running `runEscalationCheck` escalates overdue unresolved complaints exactly once and preserves history.
- [ ] Homepage statistics match real Firestore totals (zero fabricated values).
