# Civic AI — Public Grievance Redressal Management System

> **Independent Platform Notice:** Civic AI is an independent public grievance management platform designed to improve public accountability, complaint transparency, and citizen–authority communication. It is **not** an officially operated government portal unless formally authorized.

## Stack

- **Frontend:** React 18, TypeScript, Vite, Tailwind CSS, Radix/Shadcn UI, Lucide React, React Router DOM, React Hook Form, Zod, Recharts, Date-fns, Sonner
- **Backend:** Firebase Authentication, Cloud Firestore, Firebase Storage, Firebase Cloud Functions v2 (Node.js 20, TypeScript), Firebase Cloud Messaging (optional web push)
- **Deployment:** Vercel (frontend) + Firebase (database, auth, storage, functions)

## Features Implemented

- **4 Strict User Roles:** Citizen, Government Employee, Administrator, Super Administrator (protected by both `ProtectedRoute` UI guards and Firestore/Storage security rules + Cloud Functions custom claims).
- **Public Portal:** Home (live Firestore stats from `publicStats/summary`), About, Services, Contact (`contactMessages`), Public Track Complaint (`trackComplaint` sanitized callable — zero PII exposure), Privacy Policy, Terms & Conditions, Help & Support.
- **Database-Driven Hierarchy:** Configurable State → District → Mandal → Village → Ward, Departments, Designations (Levels 1–5), Complaint Categories, and Escalation Policies. Zero hardcoded locations.
- **Complaint Lifecycle & Automatic Reference IDs:** Server-side transactional counter (`GRV-2026-000001`), duplicate detection window, automatic policy & officer assignment, file uploads with type/size limits, 11 complaint statuses, mandatory remarks, mandatory rejection reasons, and citizen reopen requests.
- **Automated Escalation Engine:** Scheduled Cloud Function (`autoEscalateOverdueComplaints`) running every 60 minutes plus manual admin trigger (`runEscalationCheck`). Transactional and idempotent (`${docId}_L${from}_to_L${to}`) to prevent duplicates; preserves immutable history and notifies previous officer, new officer, and citizen.
- **Notifications:** Real-time Firestore in-app notifications with unread badge and mark-all-read, plus optional FCM browser push registration.
- **Analytics & Reports:** Real Recharts charts (by Category, District, Resolved vs Pending, Monthly Trends) and Officer Performance table + CSV exports. Zero fabricated data.
- **Security & Audit Trail:** Strict `firestore.rules` & `storage.rules`, composite `firestore.indexes.json`, immutable `auditLogs` and `escalations`, and env-driven Super Admin bootstrap script.

## Quick Start

1. Install dependencies:
   ```bash
   npm install
   npm --prefix functions install
   ```
2. Copy `.env.example` to `.env` and fill in your Firebase Web App config (see `DEPLOYMENT.md`).
3. Run locally:
   ```bash
   npm run dev
   ```
4. Build frontend & Cloud Functions:
   ```bash
   npm run build
   npm run functions:build
   ```

See [`DEPLOYMENT.md`](./DEPLOYMENT.md) for complete Firebase, Cloud Functions, Super Admin bootstrap, GitHub, and Vercel deployment instructions.
