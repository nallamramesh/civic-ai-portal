import * as admin from 'firebase-admin';

if (!admin.apps.length) {
  admin.initializeApp();
}

export const db = admin.firestore();
export const auth = admin.auth();
export const messaging = admin.messaging();
export const FieldValue = admin.firestore.FieldValue;
export const Timestamp = admin.firestore.Timestamp;

export const REGION = process.env.FUNCTIONS_REGION || 'asia-south1';

export const OPEN_STATUSES = [
  'Submitted',
  'Assigned',
  'Received',
  'Under Review',
  'In Progress',
  'Action Taken',
  'Escalated',
  'Reopened',
];

export const INVESTIGATION_STATUSES = [
  'Received',
  'Under Review',
  'In Progress',
  'Action Taken',
];

export const RESOLVED_STATUSES = ['Resolved', 'Closed'];
