import { onSchedule } from 'firebase-functions/v2/scheduler';
import { onCall, HttpsError } from 'firebase-functions/v2/https';
import { db, FieldValue, OPEN_STATUSES, REGION, RESOLVED_STATUSES, Timestamp } from './config';
import { findResponsibleOfficer, resolveEscalationPolicy } from './assignment';
import { createNotification } from './notifications';
import { writeAuditLog } from './audit';
import { recomputePublicStats } from './reference';

interface EscalationSummary {
  checked: number;
  escalated: number;
  skipped: number;
  errors: number;
}

async function processOverdueEscalations(triggeredBy: 'scheduler' | 'admin'): Promise<EscalationSummary> {
  const settingsSnap = await db.collection('systemSettings').doc('global').get();
  if (settingsSnap.exists && settingsSnap.data()?.autoEscalationEnabled === false && triggeredBy === 'scheduler') {
    return { checked: 0, escalated: 0, skipped: 0, errors: 0 };
  }

  const now = Timestamp.now();
  const snap = await db
    .collection('complaints')
    .where('status', 'in', OPEN_STATUSES)
    .where('escalationDeadline', '<=', now)
    .get();

  const summary: EscalationSummary = {
    checked: snap.size,
    escalated: 0,
    skipped: 0,
    errors: 0,
  };

  for (const doc of snap.docs) {
    try {
      const data = doc.data();
      const currentLevel = Number(data.currentEscalationLevel || 1);

      // Load policy (prefer stored policyId if active, otherwise resolve dynamically)
      let policy = null;
      if (data.escalationPolicyId) {
        const pSnap = await db.collection('escalationPolicies').doc(String(data.escalationPolicyId)).get();
        if (pSnap.exists && pSnap.data()?.active) {
          const pData = pSnap.data()!;
          const steps = Array.isArray(pData.steps)
            ? [...pData.steps].sort((a: any, b: any) => a.level - b.level)
            : [];
          if (steps.length > 0) {
            policy = { id: pSnap.id, name: String(pData.name || 'Policy'), steps };
          }
        }
      }
      if (!policy) {
        policy = await resolveEscalationPolicy(String(data.category), String(data.districtId));
      }

      if (!policy || policy.steps.length === 0) {
        summary.skipped += 1;
        continue;
      }

      // Find the next escalation step above current level
      const nextStep = policy.steps.find((s: any) => Number(s.level) > currentLevel);
      if (!nextStep) {
        summary.skipped += 1; // Already at highest configured authority
        continue;
      }

      const idempotencyKey = `${doc.id}_L${currentLevel}_to_L${nextStep.level}`;
      const escalationRef = db.collection('escalations').doc(idempotencyKey);

      // Find next responsible officer
      const nextOfficer = await findResponsibleOfficer(nextStep, {
        districtId: String(data.districtId || ''),
        mandalId: String(data.mandalId || ''),
        villageId: String(data.villageId || ''),
        wardId: String(data.wardId || ''),
      });

      const nextDeadline = Timestamp.fromMillis(
        Date.now() + Number(nextStep.deadlineDays || 5) * 24 * 60 * 60 * 1000
      );

      let didEscalate = false;
      let prevOfficerId: string | null = null;
      let prevAuthority = '';
      let complaintIdStr = '';
      let citizenIdStr = '';

      await db.runTransaction(async (tx) => {
        const [freshComp, existingEsc] = await Promise.all([tx.get(doc.ref), tx.get(escalationRef)]);

        if (!freshComp.exists || existingEsc.exists) {
          return;
        }
        const c = freshComp.data()!;
        const statusNow = String(c.status);

        // Rule: Never escalate resolved/closed/rejected complaints
        if (RESOLVED_STATUSES.includes(statusNow) || statusNow === 'Rejected') {
          return;
        }
        // Rule: Prevent duplicate escalation at same level
        if (Number(c.currentEscalationLevel || 1) >= Number(nextStep.level)) {
          return;
        }

        prevOfficerId = c.assignedOfficerId || null;
        prevAuthority = String(c.currentAuthority || `Level ${currentLevel}`);
        complaintIdStr = String(c.complaintId || doc.id);
        citizenIdStr = String(c.citizenId || '');

        tx.update(doc.ref, {
          assignedOfficerId: nextOfficer?.uid || null,
          assignedOfficerName: nextOfficer?.fullName || null,
          currentAuthority: nextOfficer?.designationName || nextStep.designationName,
          currentDesignationId: nextStep.designationId,
          currentEscalationLevel: nextStep.level,
          escalationPolicyId: policy!.id,
          status: 'Escalated',
          escalationDeadline: nextDeadline,
          lastEscalatedAt: FieldValue.serverTimestamp(),
          escalationCount: Number(c.escalationCount || 0) + 1,
          updatedAt: FieldValue.serverTimestamp(),
        });

        tx.set(escalationRef, {
          complaintDocId: doc.id,
          complaintId: complaintIdStr,
          fromLevel: currentLevel,
          toLevel: nextStep.level,
          fromOfficerId: prevOfficerId,
          fromOfficerName: String(c.assignedOfficerName || 'Unassigned'),
          fromAuthority: prevAuthority,
          toOfficerId: nextOfficer?.uid || null,
          toOfficerName: nextOfficer?.fullName || 'Unassigned (Pending Admin Assignment)',
          toAuthority: nextStep.designationName,
          reason: `Automatic escalation: Resolution deadline expired at Level ${currentLevel} (${prevAuthority}).`,
          policyId: policy!.id,
          previousDeadline: c.escalationDeadline || null,
          newDeadline: nextDeadline,
          triggeredBy,
          idempotencyKey,
          createdAt: FieldValue.serverTimestamp(),
        });

        const histRef = db.collection('complaintHistory').doc();
        tx.set(histRef, {
          complaintDocId: doc.id,
          complaintId: complaintIdStr,
          previousStatus: statusNow,
          newStatus: 'Escalated',
          remarks: `Automatically escalated from Level ${currentLevel} (${prevAuthority}) to Level ${nextStep.level} (${nextStep.designationName}) due to expired deadline.`,
          actorId: 'system',
          actorName: 'Automated Escalation Engine',
          actorRole: 'system',
          visibility: 'public',
          createdAt: FieldValue.serverTimestamp(),
        });

        didEscalate = true;
      });

      if (!didEscalate) {
        summary.skipped += 1;
        continue;
      }

      // Send notifications outside the transaction
      if (prevOfficerId) {
        await createNotification({
          userId: prevOfficerId,
          complaintDocId: doc.id,
          complaintId: complaintIdStr,
          title: `Complaint Escalated: ${complaintIdStr}`,
          message: `Due to an expired deadline, ${complaintIdStr} has been escalated to ${nextStep.designationName}.`,
          type: 'complaint_escalated',
        });
      }

      if (nextOfficer?.uid) {
        await createNotification({
          userId: nextOfficer.uid,
          complaintDocId: doc.id,
          complaintId: complaintIdStr,
          title: `Escalated Complaint Assigned: ${complaintIdStr}`,
          message: `${complaintIdStr} escalated from ${prevAuthority}. Action due within ${nextStep.deadlineDays} days.`,
          type: 'complaint_escalated',
        });
      }

      if (citizenIdStr) {
        await createNotification({
          userId: citizenIdStr,
          complaintDocId: doc.id,
          complaintId: complaintIdStr,
          title: `Your Complaint Was Escalated: ${complaintIdStr}`,
          message: `Because the previous deadline passed, your grievance has been escalated to ${nextStep.designationName} (Level ${nextStep.level}).`,
          type: 'complaint_escalated',
        });
      }

      await writeAuditLog({
        action: 'complaint.auto_escalated',
        entityType: 'complaint',
        entityId: doc.id,
        actorId: 'system',
        actorName: 'Automated Escalation Engine',
        actorRole: 'system',
        summary: `Escalated ${complaintIdStr} from L${currentLevel} to L${nextStep.level}`,
        details: { idempotencyKey, triggeredBy },
      });

      summary.escalated += 1;
    } catch (err) {
      console.error(`Failed escalating complaint ${doc.id}:`, err);
      summary.errors += 1;
    }
  }

  if (summary.escalated > 0) {
    await recomputePublicStats();
  }

  return summary;
}

/**
 * Scheduled Cloud Function running every 60 minutes to check overdue complaints.
 */
export const autoEscalateOverdueComplaints = onSchedule(
  {
    schedule: 'every 60 minutes',
    region: REGION,
    timeZone: 'Asia/Kolkata',
  },
  async () => {
    const result = await processOverdueEscalations('scheduler');
    console.log('Scheduled escalation run complete:', result);
  }
);

/**
 * Manual trigger callable by Administrators / Super Administrators.
 */
export const runEscalationCheck = onCall({ region: REGION }, async (request) => {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Authentication required.');
  }
  const callerSnap = await db.collection('users').doc(request.auth.uid).get();
  const role = callerSnap.data()?.role;
  if (!['admin', 'super_admin'].includes(String(role))) {
    throw new HttpsError('permission-denied', 'Only administrators can trigger escalation checks.');
  }
  const result = await processOverdueEscalations('admin');
  return result;
});
