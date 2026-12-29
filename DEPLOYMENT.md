# Deployment & Firebase Configuration Guide

Civic AI supports **two deployment modes**:

1. **Free Spark Mode (Default — `$0`, no credit card required)** — uses only **Firebase Authentication** + **Cloud Firestore**.
2. **Full Blaze Mode (Production server-side automation)** — adds **Firebase Storage** + **Cloud Functions v2** + **hourly scheduled escalation**.

---

## Option A — 100% Free Spark Mode (Recommended to Start)

`VITE_SPARK_FREE_MODE` defaults to `true`, so no credit card, no Storage bucket, and no Cloud Functions are required.

### 1. Firebase Console Setup (Free)
1. Enable **Security → Authentication → Email/Password**.
2. Enable **Databases & Storage → Firestore Database** (Production mode, `asia-south1`).
3. Add your Vercel domain (e.g., `civic-ai-portal.vercel.app`) under **Authentication → Settings → Authorized domains**.

### 2. Deploy ONLY Free Firestore Rules & Indexes (Cloud Shell)
```bash
git pull origin main
firebase deploy --only firestore:rules,firestore:indexes
```
*(No Blaze plan needed!)*

### 3. Add Environment Variables to Vercel
In **Vercel → Settings → Environment Variables**, add:
```env
VITE_FIREBASE_API_KEY=your_apiKey
VITE_FIREBASE_AUTH_DOMAIN=civic-ai-9294e.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=civic-ai-9294e
VITE_FIREBASE_STORAGE_BUCKET=civic-ai-9294e.firebasestorage.app
VITE_FIREBASE_MESSAGING_SENDER_ID=your_senderId
VITE_FIREBASE_APP_ID=your_appId
VITE_FIREBASE_FUNCTIONS_REGION=asia-south1
VITE_SPARK_FREE_MODE=true
```
Then click **Deployments → `⋯` → Redeploy**.

### 4. Create Your First Super Admin (No Hardcoded Credentials)
**Way 1 — Directly in Firebase Console (zero CLI needed):**
1. **Authentication → Users → Add user** (enter your Super Admin email & strong password). Copy its **User UID**.
2. **Firestore Database → Start collection** named `users`, Document ID = that **User UID**, with fields:
   - `uid` (string): same User UID
   - `email` (string): same email
   - `fullName` (string): `Super Administrator`
   - `mobileNumber` (string): your mobile
   - `role` (string): `super_admin`
   - `accountStatus` (string): `active`
   - `districtId`, `mandalId`, `villageId`, `wardId` (string): `""`
3. Sign in at `/employee/login`!

**Way 2 — Via bootstrap script** (see Option B step 4 below).

### What Works Free in Spark Mode
- Citizen Registration, Login, Forgot Password, Profile
- Dynamic Geography (`District → Mandal → Village → Ward`), Departments, Designations, Categories
- Complaint submission with atomic `GRV-YYYY-NNNNNN` ID, duplicate check & officer assignment
- Compressed photo attachments (client-side JPEG compression ≤ 220 KB stored in Firestore)
- Sanitized public tracking by exact reference ID (`publicTracking/{refId}`, `list` blocked, zero PII)
- Employee dashboard, remarks, rejection reasons, forwarding, citizen reopen requests
- Manual/admin escalation check (**Run Escalation Check** button, idempotent, preserves history)
- Provisioning Employees & Admins via secondary Auth instance (keeps Admin signed in)
- Live Recharts analytics, CSV export, in-app notifications, audit logs

> **Security note:** In Spark mode, routing and escalation execute from the authenticated browser session (guarded by `firestore.rules`). For strict server-isolated production deployments, upgrade to **Blaze Mode** below.

---

## Option B — Full Blaze Mode (Server-Side Cloud Functions + Storage)

1. Upgrade your project from **Spark → Blaze** in Firebase Console.
2. Enable **Databases & Storage → Storage** (`asia-south1`).
3. Deploy everything from Cloud Shell or your terminal:
   ```bash
   npm --prefix functions install
   npm --prefix functions run build
   firebase deploy --only firestore:rules,firestore:indexes,storage:rules,functions
   ```
4. Bootstrap the first Super Admin (keep the service account JSON outside Git and delete it afterwards):
   ```bash
   export GOOGLE_APPLICATION_CREDENTIALS=/path/to/serviceAccountKey.json
   export SUPER_ADMIN_EMAIL=admin@yourdomain.org
   export SUPER_ADMIN_PASSWORD="StrongPassword123!"
   export SUPER_ADMIN_NAME="Primary Super Administrator"
   node functions/scripts/bootstrap-super-admin.mjs
   ```
5. In Vercel (and `.env`), set:
   ```env
   VITE_SPARK_FREE_MODE=false
   ```
   and **Redeploy** so the frontend calls Cloud Functions v2 and Firebase Storage (with hourly scheduled automatic escalation via Pub/Sub).
