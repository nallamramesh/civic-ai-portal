import { db, FieldValue } from './config';

/**
 * Generates a unique, sequential, tamper-resistant complaint reference number
 * such as GRV-2026-000001 inside a Firestore transaction.
 */
export async function generateComplaintReference(prefix = 'GRV'): Promise<string> {
  const year = new Date().getUTCFullYear();
  const counterRef = db.collection('systemCounters').doc(`complaints_${year}`);

  const seq = await db.runTransaction(async (tx) => {
    const snap = await tx.get(counterRef);
    const current = snap.exists ? Number(snap.data()?.seq || 0) : 0;
    const next = current + 1;
    tx.set(
      counterRef,
      {
        seq: next,
        year,
        prefix,
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true }
    );
    return next;
  });

  return `${prefix}-${year}-${String(seq).padStart(6, '0')}`;
}

/**
 * Recomputes publicStats/summary safely from real Firestore documents.
 */
export async function recomputePublicStats(): Promise<void> {
  const snap = await db.collection('complaints').select('status').get();
  let totalComplaints = 0;
  let resolvedComplaints = 0;
  let pendingComplaints = 0;
  let underInvestigation = 0;
  let escalatedComplaints = 0;

  snap.forEach((doc) => {
    totalComplaints += 1;
    const status = String(doc.data().status || '');
    if (status === 'Resolved' || status === 'Closed') {
      resolvedComplaints += 1;
    } else if (status === 'Rejected') {
      // Rejected is closed/not pending
    } else {
      pendingComplaints += 1;
      if (['Received', 'Under Review', 'In Progress', 'Action Taken'].includes(status)) {
        underInvestigation += 1;
      }
      if (status === 'Escalated') {
        escalatedComplaints += 1;
      }
    }
  });

  await db.collection('publicStats').doc('summary').set({
    totalComplaints,
    resolvedComplaints,
    pendingComplaints,
    underInvestigation,
    escalatedComplaints,
    updatedAt: FieldValue.serverTimestamp(),
  });
}
