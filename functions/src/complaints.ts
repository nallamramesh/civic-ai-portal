import { onCall, HttpsError } from 'firebase-functions/v2/https';
import { z } from 'zod';
import { db, FieldValue, REGION, RESOLVED_STATUSES, Timestamp } from './config';
import { generateComplaintReference, recomputePublicStats } from './reference';
import { findResponsibleOfficer, resolveEscalationPolicy } from './assignment';
import { createNotification } from './notifications';
import { writeAuditLog } from './audit';

const attachmentSchema = z.object({
  id: z.string(),
  name: z.string().max(150),
  url: z.string().url(),
  path: z.string().max(300),
  contentType: z.string().max(100),
  size: z.number().positive().max(10 * 1024 * 1024),
  kind: z.enum(['photo', 'document', 'action_photo', 'resolution_report']),
  uploadedBy: z.string(),
  uploadedAt: z.string(),
});

const submitComplaintSchema = z.object({
  title: z.string().trim().min(6).max(140),
  category: z.string().min(1),
  description: z.string().trim().min(20).max(3000),
  districtId: z.string().min(1),
  mandalId: z.string().min(1),
  villageId: z.string().min(1),
  wardId: z.string().min(1),
  address: z.string().trim().min(8).max(400),
  landmark: z.string().trim().max(200).optional().default(''),
  attachments: z.array(attachmentSchema).max(6).optional().default([]),
});

async function getCallerProfile(uid: string) {
  const snap = await db.collection('users').doc(uid).get();
  if (!snap.exists) {
    throw new HttpsError('permission-denied', 'User profile not found.');
  }
  const data = snap.data()!;
  if (data.accountStatus !== 'active') {
    throw new HttpsError('permission-denied', 'Your account is not active.');
  }
  return { uid, ...data } as Record<string, any>;
}

async function resolveName(collectionName: string, docId: string): Promise<string> {
  if (!docId) return '';
  const snap = await db.collection(collectionName).doc(docId).get();
  return snap.exists ? String(snap.data()?.name || docId) : docId;
}

export const submitComplaint = onCall({ region: REGION }, async (request) => {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'You must be signed in to submit a complaint.');
  }

  const parsed = submitComplaintSchema.safeParse(request.data);
  if (!parsed.success) {
    throw new HttpsError('invalid-argument', parsed.error.issues[0]?.message || 'Invalid complaint data.');
  }

  const input = parsed.data;
  const caller = await getCallerProfile(request.auth.uid);
  if (caller.role !== 'citizen') {
    throw new HttpsError('permission-denied', 'Only citizen accounts can submit public grievances.');
  }

  // Load system settings for prefix and duplicate detection window
  const settingsSnap = await db.collection('systemSettings').doc('global').get();
  const settings = settingsSnap.exists ? settingsSnap.data()! : {};
  const prefix = String(settings.referencePrefix || 'GRV');
  const duplicateWindowHours = Number(settings.duplicateDetectionWindowHours ?? 24);

  // Duplicate submission guard
  if (duplicateWindowHours > 0) {
    const cutoff = Timestamp.fromMillis(Date.now() - duplicateWindowHours * 60 * 60 * 1000);
    const dupSnap = await db
      .collection('complaints')
      .where('citizenId', '==', caller.uid)
      .where('category', '==', input.category)
      .where('wardId', '==', input.wardId)
      .where('createdAt', '>=', cutoff)
      .get();

    const normalizedTitle = input.title.toLowerCase();
    const isDuplicate = dupSnap.docs.some(
      (d) => String(d.data().title || '').trim().toLowerCase() === normalizedTitle
    );
    if (isDuplicate) {
      throw new HttpsError(
        'already-exists',
        `A similar complaint in the same category and ward was already submitted within the last ${duplicateWindowHours} hours.`
      );
    }
  }

  // Resolve location and category names server-side
  const [districtName, mandalName, villageName, wardName, categorySnap] = await Promise.all([
    resolveName('districts', input.districtId),
    resolveName('mandals', input.mandalId),
    resolveName('villages', input.villageId),
    resolveName('wards', input.wardId),
    db.collection('complaintCategories').doc(input.category).get(),
  ]);

  const categoryName = categorySnap.exists ? String(categorySnap.data()?.name || input.category) : input.category;
  const departmentId = categorySnap.exists ? String(categorySnap.data()?.departmentId || '') : '';
  const departmentName = categorySnap.exists ? String(categorySnap.data()?.departmentName || '') : '';

  // Resolve escalation policy and initial responsible officer
  const policy = await resolveEscalationPolicy(input.category, input.districtId);
  const step1 = policy?.steps[0] || null;
  const initialOfficer = step1
    ? await findResponsibleOfficer(step1, {
        districtId: input.districtId,
        mandalId: input.mandalId,
        villageId: input.villageId,
        wardId: input.wardId,
      })
    : null;

  const deadlineDays = step1?.deadlineDays || 3;
  const escalationDeadline = Timestamp.fromMillis(Date.now() + deadlineDays * 24 * 60 * 60 * 1000);
  const complaintId = await generateComplaintReference(prefix);

  const complaintRef = db.collection('complaints').doc();
  const initialStatus = initialOfficer ? 'Assigned' : 'Submitted';
  const currentAuthority = initialOfficer
    ? initialOfficer.designationName
    : step1?.designationName || 'Pending Administrative Assignment';

  await complaintRef.set({
    complaintId,
    citizenId: caller.uid,
    citizenName: String(caller.fullName || 'Citizen'),
    title: input.title,
    description: input.description,
    category: input.category,
    categoryName,
    departmentId,
    departmentName,
    districtId: input.districtId,
    districtName,
    mandalId: input.mandalId,
    mandalName,
    villageId: input.villageId,
    villageName,
    wardId: input.wardId,
    wardName,
    address: input.address,
    landmark: input.landmark || '',
    attachments: input.attachments,
    actionAttachments: [],
    assignedOfficerId: initialOfficer?.uid || null,
    assignedOfficerName: initialOfficer?.fullName || null,
    currentAuthority,
    currentDesignationId: step1?.designationId || null,
    currentEscalationLevel: step1?.level || 1,
    escalationPolicyId: policy?.id || null,
    status: initialStatus,
    reopenCount: 0,
    escalationCount: 0,
    createdAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
    escalationDeadline,
  });

  // Record initial public history entry
  await db.collection('complaintHistory').add({
    complaintDocId: complaintRef.id,
    complaintId,
    previousStatus: null,
    newStatus: initialStatus,
    remarks: initialOfficer
      ? `Complaint submitted and automatically assigned to ${initialOfficer.fullName} (${initialOfficer.designationName}) for ${wardName}.`
      : 'Complaint submitted successfully and queued for officer assignment by the administration.',
    actorId: caller.uid,
    actorName: String(caller.fullName || 'Citizen'),
    actorRole: 'citizen',
    visibility: 'public',
    createdAt: FieldValue.serverTimestamp(),
  });

  // Notifications
  await createNotification({
    userId: caller.uid,
    complaintDocId: complaintRef.id,
    complaintId,
    title: `Complaint ${complaintId} Submitted`,
    message: initialOfficer
      ? `Your grievance "${input.title}" has been assigned to ${initialOfficer.designationName}.`
      : `Your grievance "${input.title}" has been received and is awaiting assignment.`,
    type: 'complaint_submitted',
  });

  if (initialOfficer) {
    await createNotification({
      userId: initialOfficer.uid,
      complaintDocId: complaintRef.id,
      complaintId,
      title: `New Complaint Assigned: ${complaintId}`,
      message: `"${input.title}" in ${wardName}, ${villageName} requires action within ${deadlineDays} days.`,
      type: 'complaint_assigned',
    });
  }

  await writeAuditLog({
    action: 'complaint.created',
    entityType: 'complaint',
    entityId: complaintRef.id,
    actorId: caller.uid,
    actorName: String(caller.fullName || 'Citizen'),
    actorRole: 'citizen',
    summary: `Submitted grievance ${complaintId} (${categoryName})`,
    details: { complaintId, districtId: input.districtId, wardId: input.wardId, assignedOfficerId: initialOfficer?.uid || null },
  });

  await recomputePublicStats();

  return {
    id: complaintRef.id,
    complaintId,
    status: initialStatus,
    currentAuthority,
    assignedOfficerName: initialOfficer?.fullName || null,
    escalationDeadline: escalationDeadline.toDate().toISOString(),
  };
});

const updateStatusSchema = z.object({
  complaintDocId: z.string().min(1),
  status: z.enum([
    'Received',
    'Under Review',
    'In Progress',
    'Action Taken',
    'Resolved',
    'Rejected',
    'Closed',
  ]),
  remarks: z.string().trim().min(5).max(2000),
  visibility: z.enum(['public', 'internal']).default('public'),
  rejectionReason: z.string().trim().max(1000).optional(),
  attachments: z.array(attachmentSchema).max(5).optional().default([]),
});

export const updateComplaintStatus = onCall({ region: REGION }, async (request) => {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Authentication required.');
  }

  const parsed = updateStatusSchema.safeParse(request.data);
  if (!parsed.success) {
    throw new HttpsError('invalid-argument', parsed.error.issues[0]?.message || 'Invalid status update.');
  }

  const input = parsed.data;
  if (input.status === 'Rejected' && (!input.rejectionReason || input.rejectionReason.trim().length < 10)) {
    throw new HttpsError('invalid-argument', 'A rejection reason (minimum 10 characters) is required.');
  }

  const caller = await getCallerProfile(request.auth.uid);
  if (!['employee', 'admin', 'super_admin'].includes(caller.role)) {
    throw new HttpsError('permission-denied', 'Only authorized officers or administrators can update complaint statuses.');
  }

  const ref = db.collection('complaints').doc(input.complaintDocId);
  const snap = await ref.get();
  if (!snap.exists) {
    throw new HttpsError('not-found', 'Complaint not found.');
  }

  const complaint = snap.data()!;

  // Officer jurisdiction authorization check
  if (caller.role === 'employee') {
    const isAssigned = complaint.assignedOfficerId === caller.uid;
    const inJurisdiction =
      (caller.hierarchyLevel === 1 && caller.wardId && complaint.wardId === caller.wardId) ||
      (caller.hierarchyLevel === 2 && caller.villageId && complaint.villageId === caller.villageId) ||
      (caller.hierarchyLevel === 3 && caller.mandalId && complaint.mandalId === caller.mandalId) ||
      (Number(caller.hierarchyLevel || 0) >= 4 && caller.districtId && complaint.districtId === caller.districtId);

    if (!isAssigned && !inJurisdiction) {
      throw new HttpsError('permission-denied', 'This complaint is outside your authorized jurisdiction.');
    }
  }

  const prevStatus = String(complaint.status);
  const updates: Record<string, any> = {
    status: input.status,
    updatedAt: FieldValue.serverTimestamp(),
  };

  if (input.status === 'Resolved') {
    updates.resolvedAt = FieldValue.serverTimestamp();
    updates.resolutionRemarks = input.remarks;
  } else if (input.status === 'Closed') {
    updates.closedAt = FieldValue.serverTimestamp();
    if (!complaint.resolvedAt) updates.resolvedAt = FieldValue.serverTimestamp();
  } else if (input.status === 'Rejected') {
    updates.rejectionReason = input.rejectionReason;
  }

  if (input.attachments.length > 0) {
    updates.actionAttachments = FieldValue.arrayUnion(...input.attachments);
  }

  await ref.update(updates);

  await db.collection('complaintHistory').add({
    complaintDocId: ref.id,
    complaintId: complaint.complaintId,
    previousStatus: prevStatus,
    newStatus: input.status,
    remarks: input.status === 'Rejected' ? `${input.remarks}\nRejection Reason: ${input.rejectionReason}` : input.remarks,
    actorId: caller.uid,
    actorName: String(caller.fullName || 'Officer'),
    actorRole: caller.role,
    visibility: input.visibility,
    attachments: input.attachments,
    createdAt: FieldValue.serverTimestamp(),
  });

  if (input.visibility === 'public') {
    const notifType =
      input.status === 'Resolved'
        ? 'complaint_resolved'
        : input.status === 'Rejected'
          ? 'complaint_rejected'
          : input.status === 'Received'
            ? 'officer_acknowledged'
            : 'status_changed';

    await createNotification({
      userId: String(complaint.citizenId),
      complaintDocId: ref.id,
      complaintId: String(complaint.complaintId),
      title: `${complaint.complaintId}: ${input.status}`,
      message: input.remarks.slice(0, 180),
      type: notifType,
    });
  }

  await writeAuditLog({
    action: 'complaint.status_updated',
    entityType: 'complaint',
    entityId: ref.id,
    actorId: caller.uid,
    actorName: String(caller.fullName || 'Officer'),
    actorRole: caller.role,
    summary: `Updated ${complaint.complaintId} from ${prevStatus} to ${input.status}`,
    details: { visibility: input.visibility },
  });

  await recomputePublicStats();
  return { success: true, status: input.status };
});

const reopenSchema = z.object({
  complaintDocId: z.string().min(1),
  reason: z.string().trim().min(10).max(1000),
});

export const reopenComplaint = onCall({ region: REGION }, async (request) => {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Please sign in.');
  }

  const parsed = reopenSchema.safeParse(request.data);
  if (!parsed.success) {
    throw new HttpsError('invalid-argument', parsed.error.issues[0]?.message || 'Invalid reopen request.');
  }

  const caller = await getCallerProfile(request.auth.uid);
  const ref = db.collection('complaints').doc(parsed.data.complaintDocId);
  const snap = await ref.get();
  if (!snap.exists) {
    throw new HttpsError('not-found', 'Complaint not found.');
  }

  const complaint = snap.data()!;
  if (complaint.citizenId !== caller.uid && !['admin', 'super_admin'].includes(caller.role)) {
    throw new HttpsError('permission-denied', 'You can only reopen your own complaints.');
  }

  if (!RESOLVED_STATUSES.includes(String(complaint.status)) && complaint.status !== 'Rejected') {
    throw new HttpsError('failed-precondition', 'Only resolved, closed, or rejected complaints can be reopened.');
  }

  const settingsSnap = await db.collection('systemSettings').doc('global').get();
  const maxReopen = Number(settingsSnap.data()?.maxReopenCount ?? 3);
  const currentReopenCount = Number(complaint.reopenCount || 0);
  if (currentReopenCount >= maxReopen) {
    throw new HttpsError('failed-precondition', `This complaint has reached the maximum reopen limit (${maxReopen}).`);
  }

  const newDeadline = Timestamp.fromMillis(Date.now() + 3 * 24 * 60 * 60 * 1000);
  const prevStatus = String(complaint.status);

  await ref.update({
    status: 'Reopened',
    reopenReason: parsed.data.reason,
    reopenCount: currentReopenCount + 1,
    escalationDeadline: newDeadline,
    updatedAt: FieldValue.serverTimestamp(),
  });

  await db.collection('complaintHistory').add({
    complaintDocId: ref.id,
    complaintId: complaint.complaintId,
    previousStatus: prevStatus,
    newStatus: 'Reopened',
    remarks: `Citizen requested reopening: ${parsed.data.reason}`,
    actorId: caller.uid,
    actorName: String(caller.fullName || 'Citizen'),
    actorRole: caller.role,
    visibility: 'public',
    createdAt: FieldValue.serverTimestamp(),
  });

  if (complaint.assignedOfficerId) {
    await createNotification({
      userId: String(complaint.assignedOfficerId),
      complaintDocId: ref.id,
      complaintId: String(complaint.complaintId),
      title: `Complaint Reopened: ${complaint.complaintId}`,
      message: `Citizen reopened the grievance. Reason: ${parsed.data.reason.slice(0, 140)}`,
      type: 'complaint_reopened',
    });
  }

  await recomputePublicStats();
  return { success: true, status: 'Reopened' };
});

const forwardSchema = z.object({
  complaintDocId: z.string().min(1),
  targetOfficerId: z.string().min(1),
  remarks: z.string().trim().min(5).max(1000),
});

export const forwardComplaint = onCall({ region: REGION }, async (request) => {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Authentication required.');
  }

  const parsed = forwardSchema.safeParse(request.data);
  if (!parsed.success) {
    throw new HttpsError('invalid-argument', parsed.error.issues[0]?.message || 'Invalid forward request.');
  }

  const caller = await getCallerProfile(request.auth.uid);
  if (!['employee', 'admin', 'super_admin'].includes(caller.role)) {
    throw new HttpsError('permission-denied', 'Insufficient permissions.');
  }

  const [compSnap, targetSnap] = await Promise.all([
    db.collection('complaints').doc(parsed.data.complaintDocId).get(),
    db.collection('users').doc(parsed.data.targetOfficerId).get(),
  ]);

  if (!compSnap.exists) throw new HttpsError('not-found', 'Complaint not found.');
  if (!targetSnap.exists || targetSnap.data()?.accountStatus !== 'active') {
    throw new HttpsError('not-found', 'Target officer account not found or inactive.');
  }

  const complaint = compSnap.data()!;
  const target = targetSnap.data()!;

  const newAuthority = String(target.designationName || 'Assigned Authority');
  const newLevel = Number(target.hierarchyLevel || complaint.currentEscalationLevel || 1);

  await compSnap.ref.update({
    assignedOfficerId: targetSnap.id,
    assignedOfficerName: String(target.fullName || ''),
    currentAuthority: newAuthority,
    currentDesignationId: String(target.designationId || ''),
    currentEscalationLevel: newLevel,
    status: 'Assigned',
    updatedAt: FieldValue.serverTimestamp(),
  });

  await db.collection('complaintHistory').add({
    complaintDocId: compSnap.id,
    complaintId: complaint.complaintId,
    previousStatus: complaint.status,
    newStatus: 'Assigned',
    remarks: `Forwarded to ${target.fullName} (${newAuthority}): ${parsed.data.remarks}`,
    actorId: caller.uid,
    actorName: String(caller.fullName || 'Officer'),
    actorRole: caller.role,
    visibility: 'public',
    createdAt: FieldValue.serverTimestamp(),
  });

  await createNotification({
    userId: targetSnap.id,
    complaintDocId: compSnap.id,
    complaintId: String(complaint.complaintId),
    title: `Forwarded Complaint: ${complaint.complaintId}`,
    message: `${caller.fullName} forwarded "${complaint.title}" to you.`,
    type: 'complaint_assigned',
  });

  await createNotification({
    userId: String(complaint.citizenId),
    complaintDocId: compSnap.id,
    complaintId: String(complaint.complaintId),
    title: `Complaint Reassigned: ${complaint.complaintId}`,
    message: `Your complaint has been forwarded to ${newAuthority}.`,
    type: 'status_changed',
  });

  await writeAuditLog({
    action: 'complaint.forwarded',
    entityType: 'complaint',
    entityId: compSnap.id,
    actorId: caller.uid,
    actorName: String(caller.fullName || 'Officer'),
    actorRole: caller.role,
    summary: `Forwarded ${complaint.complaintId} to ${target.fullName} (${newAuthority})`,
  });

  return { success: true };
});

/**
 * Public sanitized complaint tracker (NEVER leaks citizen PII or internal notes).
 */
export const trackComplaint = onCall({ region: REGION }, async (request) => {
  const refNumber = String(request.data?.complaintId || '').trim().toUpperCase();
  if (!refNumber || refNumber.length < 6 || refNumber.length > 32) {
    throw new HttpsError('invalid-argument', 'Please provide a valid complaint reference number.');
  }

  const snap = await db
    .collection('complaints')
    .where('complaintId', '==', refNumber)
    .limit(1)
    .get();

  if (snap.empty) {
    throw new HttpsError('not-found', `No complaint found with reference number "${refNumber}".`);
  }

  const doc = snap.docs[0];
  const d = doc.data();

  const [histSnap, escSnap] = await Promise.all([
    db
      .collection('complaintHistory')
      .where('complaintDocId', '==', doc.id)
      .where('visibility', '==', 'public')
      .orderBy('createdAt', 'asc')
      .get(),
    db
      .collection('escalations')
      .where('complaintDocId', '==', doc.id)
      .orderBy('createdAt', 'asc')
      .get(),
  ]);

  const toIso = (val: any) => (val && typeof val.toDate === 'function' ? val.toDate().toISOString() : null);

  return {
    complaintId: d.complaintId,
    title: d.title,
    categoryName: d.categoryName || d.category,
    districtName: d.districtName || '',
    mandalName: d.mandalName || '',
    villageName: d.villageName || '',
    wardName: d.wardName || '',
    status: d.status,
    currentAuthority: d.currentAuthority || 'Assigned Authority',
    currentEscalationLevel: Number(d.currentEscalationLevel || 1),
    resolutionRemarks: d.resolutionRemarks || undefined,
    rejectionReason: d.rejectionReason || undefined,
    createdAt: toIso(d.createdAt),
    updatedAt: toIso(d.updatedAt),
    escalationDeadline: toIso(d.escalationDeadline),
    resolvedAt: toIso(d.resolvedAt),
    history: histSnap.docs.map((h) => ({
      newStatus: h.data().newStatus,
      previousStatus: h.data().previousStatus || null,
      remarks: h.data().remarks,
      actorRole: h.data().actorRole,
      actorName: h.data().actorRole === 'citizen' ? 'Citizen' : h.data().actorName,
      createdAt: toIso(h.data().createdAt),
    })),
    escalations: escSnap.docs.map((e) => ({
      fromLevel: Number(e.data().fromLevel || 1),
      toLevel: Number(e.data().toLevel || 2),
      fromAuthority: String(e.data().fromAuthority || ''),
      toAuthority: String(e.data().toAuthority || ''),
      reason: String(e.data().reason || ''),
      createdAt: toIso(e.data().createdAt),
    })),
  };
});
