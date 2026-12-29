#!/usr/bin/env node
/**
 * Secure one-time bootstrap script for provisioning the FIRST Super Administrator account.
 * NEVER hardcode passwords or commit service account keys.
 *
 * Usage:
 *   export GOOGLE_APPLICATION_CREDENTIALS=/path/to/serviceAccountKey.json
 *   export SUPER_ADMIN_EMAIL=admin@yourdomain.org
 *   export SUPER_ADMIN_PASSWORD="StrongPassword123!"
 *   export SUPER_ADMIN_NAME="Primary Super Administrator"
 *   node functions/scripts/bootstrap-super-admin.mjs
 */
import admin from 'firebase-admin';

const email = process.env.SUPER_ADMIN_EMAIL;
const password = process.env.SUPER_ADMIN_PASSWORD;
const fullName = process.env.SUPER_ADMIN_NAME || 'Super Administrator';
const mobileNumber = process.env.SUPER_ADMIN_PHONE || '';

if (!email || !password || password.length < 10) {
  console.error(
    'Error: Provide SUPER_ADMIN_EMAIL and SUPER_ADMIN_PASSWORD (min 10 chars) via environment variables.'
  );
  process.exit(1);
}

admin.initializeApp();
const auth = admin.auth();
const db = admin.firestore();

async function main() {
  let userRecord;
  try {
    userRecord = await auth.getUserByEmail(email);
    console.log(`Found existing user ${userRecord.uid} for ${email}. Updating claims...`);
  } catch {
    userRecord = await auth.createUser({
      email,
      password,
      displayName: fullName,
      emailVerified: true,
    });
    console.log(`Created user ${userRecord.uid} for ${email}.`);
  }

  await auth.setCustomUserClaims(userRecord.uid, { role: 'super_admin' });

  await db
    .collection('users')
    .doc(userRecord.uid)
    .set(
      {
        uid: userRecord.uid,
        role: 'super_admin',
        accountStatus: 'active',
        fullName,
        email,
        mobileNumber,
        employeeId: 'SA-001',
        districtId: '',
        mandalId: '',
        villageId: '',
        wardId: '',
        permissions: [
          'complaints.view_all',
          'complaints.update_status',
          'complaints.forward',
          'employees.manage',
          'geography.manage',
          'categories.manage',
          'escalation.manage',
          'analytics.view',
          'admins.manage',
          'permissions.manage',
          'audit.view',
          'settings.manage',
        ],
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      },
      { merge: true }
    );

  // Initialize default system settings doc if absent
  await db
    .collection('systemSettings')
    .doc('global')
    .set(
      {
        id: 'global',
        portalName: 'Civic AI',
        organizationDisclaimer:
          'Independent public grievance management platform. Not an officially operated government portal unless formally authorized.',
        supportEmail: process.env.SUPPORT_EMAIL || 'support@civic-ai.example',
        supportPhone: process.env.SUPPORT_PHONE || '',
        defaultStateName: '',
        maxUploadSizeMb: 5,
        maxAttachmentsPerComplaint: 5,
        autoEscalationEnabled: true,
        escalationCheckIntervalMinutes: 60,
        allowCitizenReopen: true,
        maxReopenCount: 3,
        duplicateDetectionWindowHours: 24,
        referencePrefix: 'GRV',
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      },
      { merge: true }
    );

  // Initialize publicStats summary doc if absent
  const statsRef = db.collection('publicStats').doc('summary');
  if (!(await statsRef.get()).exists) {
    await statsRef.set({
      totalComplaints: 0,
      resolvedComplaints: 0,
      pendingComplaints: 0,
      underInvestigation: 0,
      escalatedComplaints: 0,
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    });
  }

  console.log(`Super Administrator ready: ${email} (uid: ${userRecord.uid})`);
  process.exit(0);
}

main().catch((err) => {
  console.error('Bootstrap failed:', err);
  process.exit(1);
});
