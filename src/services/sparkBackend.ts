import { deleteApp } from 'firebase/app';
import { createUserWithEmailAndPassword, signOut as fbSignOut, updateProfile } from 'firebase/auth';
import {
  Timestamp,
  addDoc,
  arrayUnion,
  collection,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { assertFirebaseConfigured, createSecondaryAuthApp } from '@/lib/firebase';
import { ACTIVE_OPEN_STATUSES, RESOLVED_STATUSES } from '@/lib/constants';
import { sanitizeFileName, toDate, validateUploadFile } from '@/lib/utils';
import type {
  Attachment,
  EscalationPolicy,
  EscalationStep,
  NotificationType,
  TrackComplaintResult,
  UserProfile,
  UserRole,
} from '@/types';

const MAX_INLINE_DATA_BYTES = 220 * 1024; // ~220 KB per file so Firestore docs stay well below 1 MB

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Failed to read selected file.'));
    reader.readAsDataURL(blob);
  });
}

/**
 * Compresses images client-side using HTML5 Canvas so attachments work 100% free
 * on the Firebase Spark plan (no paid Firebase Storage required).
 */
export async function encodeAttachmentsForSpark(
  files: File[],
  kind: Attachment['kind'],
  uploadedBy: string
): Promise<Attachment[]> {
  const results: Attachment[] = [];

  for (const file of files) {
    const isImg = kind === 'photo' || kind === 'action_photo';
    const err = validateUploadFile(file, isImg ? 'photo' : 'document', 5);
    if (err) throw new Error(err);

    let dataUrl: string;
    let finalType = file.type;
    let finalSize = file.size;

    if (file.type.startsWith('image/')) {
      const bitmapUrl = URL.createObjectURL(file);
      try {
        const img = new Image();
        await new Promise<void>((res, rej) => {
          img.onload = () => res();
          img.onerror = () => rej(new Error(`Unable to process image "${file.name}".`));
          img.src = bitmapUrl;
        });
        const maxDim = 960;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('Image compression unavailable in this browser.');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

        const compressedBlob = await new Promise<Blob | null>((res) =>
          canvas.toBlob(res, 'image/jpeg', 0.72)
        );
        if (!compressedBlob || compressedBlob.size > MAX_INLINE_DATA_BYTES) {
          const smallerBlob = await new Promise<Blob | null>((res) =>
            canvas.toBlob(res, 'image/jpeg', 0.45)
          );
          if (!smallerBlob || smallerBlob.size > MAX_INLINE_DATA_BYTES) {
            throw new Error(
              `Free Spark plan image "${file.name}" could not be compressed under 220 KB. Please choose a smaller photo.`
            );
          }
          dataUrl = await blobToDataUrl(smallerBlob);
          finalSize = smallerBlob.size;
        } else {
          dataUrl = await blobToDataUrl(compressedBlob);
          finalSize = compressedBlob.size;
        }
        finalType = 'image/jpeg';
      } finally {
        URL.revokeObjectURL(bitmapUrl);
      }
    } else {
      if (file.size > MAX_INLINE_DATA_BYTES) {
        throw new Error(
          `In Free Spark mode (no Firebase Storage), document "${file.name}" must be under 220 KB. Compress the PDF or attach a photo.`
        );
      }
      dataUrl = await blobToDataUrl(file);
    }

    const id = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}_${sanitizeFileName(file.name)}`;
    results.push({
      id,
      name: file.name,
      url: dataUrl,
      path: `inline-spark/${id}`,
      contentType: finalType,
      size: finalSize,
      kind,
      uploadedBy,
      uploadedAt: new Date().toISOString(),
    });
  }

  return results;
}

async function resolveName(col: string, id?: string): Promise<string> {
  if (!id) return '';
  const { db } = assertFirebaseConfigured();
  const snap = await getDoc(doc(db, col, id));
  return snap.exists() ? String(snap.data()?.name || id) : id;
}

async function getCurrentCaller(): Promise<UserProfile> {
  const { auth, db } = assertFirebaseConfigured();
  const u = auth.currentUser;
  if (!u) throw new Error('You must be signed in to perform this action.');
  const snap = await getDoc(doc(db, 'users', u.uid));
  if (!snap.exists()) throw new Error('User profile not found.');
  const profile = { uid: snap.id, ...snap.data() } as UserProfile;
  if (profile.accountStatus !== 'active') throw new Error('Your account is not active.');
  return profile;
}

async function writeNotificationSpark(params: {
  userId: string;
  complaintDocId?: string;
  complaintId?: string;
  title: string;
  message: string;
  type: NotificationType;
}) {
  if (!params.userId) return;
  try {
    const { db } = assertFirebaseConfigured();
    const ref = doc(collection(db, 'notifications'));
    await setDoc(ref, {
      notificationId: ref.id,
      userId: params.userId,
      complaintDocId: params.complaintDocId || '',
      complaintId: params.complaintId || '',
      title: params.title,
      message: params.message,
      type: params.type,
      read: false,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    console.warn('Spark notification skipped:', err);
  }
}

async function writeAuditSpark(params: {
  action: string;
  entityType: string;
  entityId: string;
  actor: UserProfile | { uid: string; fullName: string; role: string };
  summary: string;
  details?: Record<string, unknown>;
}) {
  try {
    const { db } = assertFirebaseConfigured();
    await addDoc(collection(db, 'auditLogs'), {
      action: params.action,
      entityType: params.entityType,
      entityId: params.entityId,
      actorId: params.actor.uid,
      actorName: params.actor.fullName,
      actorRole: params.actor.role,
      summary: params.summary,
      details: params.details || {},
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    console.warn('Spark audit log skipped:', err);
  }
}

async function resolvePolicySpark(categoryId: string, districtId: string): Promise<EscalationPolicy | null> {
  const { db } = assertFirebaseConfigured();
  const snap = await getDocs(query(collection(db, 'escalationPolicies'), where('active', '==', true)));
  if (snap.empty) return null;

  let exact: EscalationPolicy | null = null;
  let byCat: EscalationPolicy | null = null;
  let fallback: EscalationPolicy | null = null;

  snap.forEach((d) => {
    const data = d.data();
    const steps = Array.isArray(data.steps)
      ? [...(data.steps as EscalationStep[])].sort((a, b) => a.level - b.level)
      : [];
    if (steps.length === 0) return;
    const pol: EscalationPolicy = {
      id: d.id,
      name: String(data.name || 'Policy'),
      categoryId: data.categoryId || null,
      districtId: data.districtId || null,
      steps,
      active: true,
    };
    if (pol.categoryId === categoryId && pol.districtId === districtId) exact = pol;
    else if (pol.categoryId === categoryId && !pol.districtId) byCat = pol;
    else if (!pol.categoryId && (!pol.districtId || pol.districtId === districtId)) fallback = pol;
  });

  return exact || byCat || fallback;
}

async function findOfficerSpark(
  step: EscalationStep,
  location: { districtId: string; mandalId: string; villageId: string; wardId: string }
): Promise<{ uid: string; fullName: string; designationName: string } | null> {
  try {
    const { db } = assertFirebaseConfigured();
    const snap = await getDocs(
      query(
        collection(db, 'users'),
        where('role', '==', 'employee'),
        where('accountStatus', '==', 'active'),
        where('designationId', '==', step.designationId)
      )
    );
    if (snap.empty) return null;
    const list = snap.docs.map((d) => ({ uid: d.id, ...d.data() }) as UserProfile);
    let found: UserProfile | undefined;
    switch (step.scope) {
      case 'ward':
        found =
          list.find((c) => c.wardId === location.wardId) ||
          list.find((c) => c.villageId === location.villageId) ||
          list.find((c) => c.mandalId === location.mandalId) ||
          list.find((c) => c.districtId === location.districtId);
        break;
      case 'village':
        found =
          list.find((c) => c.villageId === location.villageId) ||
          list.find((c) => c.mandalId === location.mandalId) ||
          list.find((c) => c.districtId === location.districtId);
        break;
      case 'mandal':
        found =
          list.find((c) => c.mandalId === location.mandalId) ||
          list.find((c) => c.districtId === location.districtId);
        break;
      case 'district':
        found = list.find((c) => c.districtId === location.districtId);
        break;
      default:
        found = list[0];
    }
    if (!found) return null;
    return {
      uid: found.uid,
      fullName: found.fullName,
      designationName: found.designationName || step.designationName,
    };
  } catch {
    return null;
  }
}

async function generateReferenceSpark(prefix = 'GRV'): Promise<string> {
  const { db } = assertFirebaseConfigured();
  const year = new Date().getUTCFullYear();
  const counterRef = doc(db, 'systemCounters', `complaints_${year}`);

  try {
    const seq = await runTransaction(db, async (tx) => {
      const snap = await tx.get(counterRef);
      const next = (snap.exists() ? Number(snap.data()?.seq || 0) : 0) + 1;
      tx.set(counterRef, { seq: next, year, prefix, updatedAt: serverTimestamp() }, { merge: true });
      return next;
    });
    return `${prefix}-${year}-${String(seq).padStart(6, '0')}`;
  } catch {
    // Fallback unique 6-digit sequence if counter transaction fails
    const ts = String(Date.now()).slice(-6);
    return `${prefix}-${year}-${ts}`;
  }
}

async function adjustPublicStatsSpark(delta: {
  total?: number;
  resolved?: number;
  pending?: number;
  underInvestigation?: number;
  escalated?: number;
}) {
  try {
    const { db } = assertFirebaseConfigured();
    const ref = doc(db, 'publicStats', 'summary');
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(ref);
      const cur = snap.exists() ? snap.data() : {};
      tx.set(ref, {
        totalComplaints: Math.max(0, Number(cur.totalComplaints || 0) + (delta.total || 0)),
        resolvedComplaints: Math.max(0, Number(cur.resolvedComplaints || 0) + (delta.resolved || 0)),
        pendingComplaints: Math.max(0, Number(cur.pendingComplaints || 0) + (delta.pending || 0)),
        underInvestigation: Math.max(0, Number(cur.underInvestigation || 0) + (delta.underInvestigation || 0)),
        escalatedComplaints: Math.max(0, Number(cur.escalatedComplaints || 0) + (delta.escalated || 0)),
        updatedAt: serverTimestamp(),
      });
    });
  } catch (err) {
    console.warn('Public stats update skipped:', err);
  }
}

/**
 * Mirrors sanitized non-PII tracking data to publicTracking/{GRV-YYYY-NNNNNN}
 * so unauthenticated citizens can track complaints by exact ID on the free Spark plan.
 */
export async function syncPublicTrackingSpark(complaintDocId: string) {
  try {
    const { db } = assertFirebaseConfigured();
    const cSnap = await getDoc(doc(db, 'complaints', complaintDocId));
    if (!cSnap.exists()) return;
    const c = cSnap.data();

    const [histSnap, escSnap] = await Promise.all([
      getDocs(
        query(
          collection(db, 'complaintHistory'),
          where('complaintDocId', '==', complaintDocId),
          where('visibility', '==', 'public'),
          orderBy('createdAt', 'asc')
        )
      ),
      getDocs(
        query(
          collection(db, 'escalations'),
          where('complaintDocId', '==', complaintDocId),
          orderBy('createdAt', 'asc')
        )
      ),
    ]);

    const toIso = (val: any) => toDate(val)?.toISOString() || null;

    await setDoc(doc(db, 'publicTracking', String(c.complaintId)), {
      complaintId: String(c.complaintId),
      title: String(c.title || ''),
      categoryName: String(c.categoryName || c.category || ''),
      districtName: String(c.districtName || ''),
      mandalName: String(c.mandalName || ''),
      villageName: String(c.villageName || ''),
      wardName: String(c.wardName || ''),
      status: String(c.status || 'Submitted'),
      currentAuthority: String(c.currentAuthority || 'Assigned Authority'),
      currentEscalationLevel: Number(c.currentEscalationLevel || 1),
      resolutionRemarks: c.resolutionRemarks || null,
      rejectionReason: c.rejectionReason || null,
      createdAt: toIso(c.createdAt) || new Date().toISOString(),
      updatedAt: toIso(c.updatedAt) || new Date().toISOString(),
      escalationDeadline: toIso(c.escalationDeadline),
      resolvedAt: toIso(c.resolvedAt),
      history: histSnap.docs.map((h) => ({
        newStatus: h.data().newStatus,
        previousStatus: h.data().previousStatus || null,
        remarks: String(h.data().remarks || ''),
        actorRole: String(h.data().actorRole || 'system'),
        actorName: h.data().actorRole === 'citizen' ? 'Citizen' : String(h.data().actorName || 'Authority'),
        createdAt: toIso(h.data().createdAt) || new Date().toISOString(),
      })),
      escalations: escSnap.docs.map((e) => ({
        fromLevel: Number(e.data().fromLevel || 1),
        toLevel: Number(e.data().toLevel || 2),
        fromAuthority: String(e.data().fromAuthority || ''),
        toAuthority: String(e.data().toAuthority || ''),
        reason: String(e.data().reason || ''),
        createdAt: toIso(e.data().createdAt) || new Date().toISOString(),
      })),
    });
  } catch (err) {
    console.warn('Public tracking sync skipped:', err);
  }
}

export async function submitComplaintSpark(payload: {
  title: string;
  category: string;
  description: string;
  districtId: string;
  mandalId: string;
  villageId: string;
  wardId: string;
  address: string;
  landmark?: string;
  attachments: Attachment[];
}) {
  const { db } = assertFirebaseConfigured();
  const caller = await getCurrentCaller();
  if (caller.role !== 'citizen') {
    throw new Error('Only citizen accounts can submit public grievances.');
  }

  const settingsSnap = await getDoc(doc(db, 'systemSettings', 'global')).catch(() => null);
  const settings = settingsSnap?.exists() ? settingsSnap.data() : {};
  const prefix = String(settings.referencePrefix || 'GRV');
  const dupHours = Number(settings.duplicateDetectionWindowHours ?? 24);

  if (dupHours > 0) {
    const cutoff = Timestamp.fromMillis(Date.now() - dupHours * 60 * 60 * 1000);
    const dupSnap = await getDocs(
      query(
        collection(db, 'complaints'),
        where('citizenId', '==', caller.uid),
        where('category', '==', payload.category),
        where('wardId', '==', payload.wardId),
        where('createdAt', '>=', cutoff)
      )
    ).catch(() => null);

    if (
      dupSnap &&
      dupSnap.docs.some(
        (d) => String(d.data().title || '').trim().toLowerCase() === payload.title.trim().toLowerCase()
      )
    ) {
      throw new Error(
        `A similar complaint in the same category and ward was already submitted within the last ${dupHours} hours.`
      );
    }
  }

  const [districtName, mandalName, villageName, wardName, catSnap] = await Promise.all([
    resolveName('districts', payload.districtId),
    resolveName('mandals', payload.mandalId),
    resolveName('villages', payload.villageId),
    resolveName('wards', payload.wardId),
    getDoc(doc(db, 'complaintCategories', payload.category)),
  ]);

  const categoryName = catSnap.exists() ? String(catSnap.data()?.name || payload.category) : payload.category;
  const departmentId = catSnap.exists() ? String(catSnap.data()?.departmentId || '') : '';
  const departmentName = catSnap.exists() ? String(catSnap.data()?.departmentName || '') : '';

  const policy = await resolvePolicySpark(payload.category, payload.districtId);
  const step1 = policy?.steps[0] || null;
  const officer = step1
    ? await findOfficerSpark(step1, {
        districtId: payload.districtId,
        mandalId: payload.mandalId,
        villageId: payload.villageId,
        wardId: payload.wardId,
      })
    : null;

  const deadlineDays = step1?.deadlineDays || 3;
  const deadline = Timestamp.fromMillis(Date.now() + deadlineDays * 24 * 60 * 60 * 1000);
  const complaintId = await generateReferenceSpark(prefix);
  const complaintRef = doc(collection(db, 'complaints'));
  const initialStatus = officer ? 'Assigned' : 'Submitted';
  const currentAuthority = officer
    ? officer.designationName
    : step1?.designationName || 'Pending Administrative Assignment';

  await setDoc(complaintRef, {
    complaintId,
    citizenId: caller.uid,
    citizenName: caller.fullName,
    title: payload.title.trim(),
    description: payload.description.trim(),
    category: payload.category,
    categoryName,
    departmentId,
    departmentName,
    districtId: payload.districtId,
    districtName,
    mandalId: payload.mandalId,
    mandalName,
    villageId: payload.villageId,
    villageName,
    wardId: payload.wardId,
    wardName,
    address: payload.address.trim(),
    landmark: payload.landmark?.trim() || '',
    attachments: payload.attachments,
    actionAttachments: [],
    assignedOfficerId: officer?.uid || null,
    assignedOfficerName: officer?.fullName || null,
    currentAuthority,
    currentDesignationId: step1?.designationId || null,
    currentEscalationLevel: step1?.level || 1,
    escalationPolicyId: policy?.id || null,
    status: initialStatus,
    reopenCount: 0,
    escalationCount: 0,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    escalationDeadline: deadline,
  });

  await addDoc(collection(db, 'complaintHistory'), {
    complaintDocId: complaintRef.id,
    complaintId,
    previousStatus: null,
    newStatus: initialStatus,
    remarks: officer
      ? `Complaint submitted and assigned to ${officer.fullName} (${officer.designationName}) for ${wardName}.`
      : 'Complaint submitted successfully and queued for officer assignment by the administration.',
    actorId: caller.uid,
    actorName: caller.fullName,
    actorRole: 'citizen',
    visibility: 'public',
    createdAt: serverTimestamp(),
  });

  await Promise.all([
    writeNotificationSpark({
      userId: caller.uid,
      complaintDocId: complaintRef.id,
      complaintId,
      title: `Complaint ${complaintId} Submitted`,
      message: officer
        ? `Your grievance "${payload.title}" has been assigned to ${officer.designationName}.`
        : `Your grievance "${payload.title}" has been received and awaits officer assignment.`,
      type: 'complaint_submitted',
    }),
    officer
      ? writeNotificationSpark({
          userId: officer.uid,
          complaintDocId: complaintRef.id,
          complaintId,
          title: `New Complaint Assigned: ${complaintId}`,
          message: `"${payload.title}" in ${wardName}, ${villageName} requires action within ${deadlineDays} days.`,
          type: 'complaint_assigned',
        })
      : Promise.resolve(),
    adjustPublicStatsSpark({ total: 1, pending: 1 }),
    syncPublicTrackingSpark(complaintRef.id),
    writeAuditSpark({
      action: 'complaint.created',
      entityType: 'complaint',
      entityId: complaintRef.id,
      actor: caller,
      summary: `Submitted grievance ${complaintId} (${categoryName})`,
    }),
  ]);

  return {
    id: complaintRef.id,
    complaintId,
    status: initialStatus,
    currentAuthority,
    assignedOfficerName: officer?.fullName || null,
    escalationDeadline: deadline.toDate().toISOString(),
  };
}

export async function updateComplaintStatusSpark(payload: {
  complaintDocId: string;
  status: string;
  remarks: string;
  visibility: 'public' | 'internal';
  rejectionReason?: string;
  attachments?: Attachment[];
}) {
  const { db } = assertFirebaseConfigured();
  const caller = await getCurrentCaller();
  if (!['employee', 'admin', 'super_admin'].includes(caller.role)) {
    throw new Error('Only officers or administrators can update complaint statuses.');
  }
  if (payload.status === 'Rejected' && (!payload.rejectionReason || payload.rejectionReason.trim().length < 10)) {
    throw new Error('A clear rejection reason (minimum 10 characters) is required.');
  }

  const ref = doc(db, 'complaints', payload.complaintDocId);
  const snap = await getDoc(ref);
  if (!snap.exists()) throw new Error('Complaint not found.');
  const complaint = snap.data();
  const prevStatus = String(complaint.status);

  const updates: Record<string, any> = {
    status: payload.status,
    updatedAt: serverTimestamp(),
  };
  if (payload.status === 'Resolved') {
    updates.resolvedAt = serverTimestamp();
    updates.resolutionRemarks = payload.remarks.trim();
  } else if (payload.status === 'Closed') {
    updates.closedAt = serverTimestamp();
    if (!complaint.resolvedAt) updates.resolvedAt = serverTimestamp();
  } else if (payload.status === 'Rejected') {
    updates.rejectionReason = payload.rejectionReason!.trim();
  }
  if (payload.attachments && payload.attachments.length > 0) {
    updates.actionAttachments = arrayUnion(...payload.attachments);
  }

  await updateDoc(ref, updates);

  await addDoc(collection(db, 'complaintHistory'), {
    complaintDocId: ref.id,
    complaintId: complaint.complaintId,
    previousStatus: prevStatus,
    newStatus: payload.status,
    remarks:
      payload.status === 'Rejected'
        ? `${payload.remarks.trim()}\nRejection Reason: ${payload.rejectionReason!.trim()}`
        : payload.remarks.trim(),
    actorId: caller.uid,
    actorName: caller.fullName,
    actorRole: caller.role,
    visibility: payload.visibility,
    attachments: payload.attachments || [],
    createdAt: serverTimestamp(),
  });

  const wasOpen = !RESOLVED_STATUSES.includes(prevStatus as any) && prevStatus !== 'Rejected';
  const nowResolved = RESOLVED_STATUSES.includes(payload.status as any);
  const nowRejected = payload.status === 'Rejected';
  const invList = ['Received', 'Under Review', 'In Progress', 'Action Taken'];
  const delta: Parameters<typeof adjustPublicStatsSpark>[0] = {};
  if (wasOpen && nowResolved) {
    delta.pending = -1;
    delta.resolved = 1;
  } else if (wasOpen && nowRejected) {
    delta.pending = -1;
  }
  if (!invList.includes(prevStatus) && invList.includes(payload.status)) delta.underInvestigation = 1;
  if (invList.includes(prevStatus) && !invList.includes(payload.status)) delta.underInvestigation = -1;
  if (prevStatus === 'Escalated' && payload.status !== 'Escalated') delta.escalated = -1;

  await Promise.all([
    adjustPublicStatsSpark(delta),
    payload.visibility === 'public'
      ? writeNotificationSpark({
          userId: String(complaint.citizenId),
          complaintDocId: ref.id,
          complaintId: String(complaint.complaintId),
          title: `${complaint.complaintId}: ${payload.status}`,
          message: payload.remarks.slice(0, 180),
          type:
            payload.status === 'Resolved'
              ? 'complaint_resolved'
              : payload.status === 'Rejected'
                ? 'complaint_rejected'
                : payload.status === 'Received'
                  ? 'officer_acknowledged'
                  : 'status_changed',
        })
      : Promise.resolve(),
    syncPublicTrackingSpark(ref.id),
    writeAuditSpark({
      action: 'complaint.status_updated',
      entityType: 'complaint',
      entityId: ref.id,
      actor: caller,
      summary: `Updated ${complaint.complaintId} from ${prevStatus} to ${payload.status}`,
    }),
  ]);

  return { success: true, status: payload.status };
}

export async function reopenComplaintSpark(complaintDocId: string, reason: string) {
  const { db } = assertFirebaseConfigured();
  const caller = await getCurrentCaller();
  const ref = doc(db, 'complaints', complaintDocId);
  const snap = await getDoc(ref);
  if (!snap.exists()) throw new Error('Complaint not found.');
  const complaint = snap.data();

  if (complaint.citizenId !== caller.uid && !['admin', 'super_admin'].includes(caller.role)) {
    throw new Error('You can only reopen your own complaints.');
  }
  if (!RESOLVED_STATUSES.includes(complaint.status) && complaint.status !== 'Rejected') {
    throw new Error('Only resolved, closed, or rejected complaints can be reopened.');
  }

  const prevStatus = String(complaint.status);
  await updateDoc(ref, {
    status: 'Reopened',
    reopenReason: reason.trim(),
    reopenCount: Number(complaint.reopenCount || 0) + 1,
    escalationDeadline: Timestamp.fromMillis(Date.now() + 3 * 24 * 60 * 60 * 1000),
    updatedAt: serverTimestamp(),
  });

  await addDoc(collection(db, 'complaintHistory'), {
    complaintDocId: ref.id,
    complaintId: complaint.complaintId,
    previousStatus: prevStatus,
    newStatus: 'Reopened',
    remarks: `Citizen requested reopening: ${reason.trim()}`,
    actorId: caller.uid,
    actorName: caller.fullName,
    actorRole: caller.role,
    visibility: 'public',
    createdAt: serverTimestamp(),
  });

  await Promise.all([
    adjustPublicStatsSpark({
      pending: 1,
      resolved: RESOLVED_STATUSES.includes(prevStatus as any) ? -1 : 0,
    }),
    complaint.assignedOfficerId
      ? writeNotificationSpark({
          userId: String(complaint.assignedOfficerId),
          complaintDocId: ref.id,
          complaintId: String(complaint.complaintId),
          title: `Complaint Reopened: ${complaint.complaintId}`,
          message: reason.slice(0, 140),
          type: 'complaint_reopened',
        })
      : Promise.resolve(),
    syncPublicTrackingSpark(ref.id),
  ]);

  return { success: true, status: 'Reopened' };
}

export async function forwardComplaintSpark(
  complaintDocId: string,
  targetOfficerId: string,
  remarks: string
) {
  const { db } = assertFirebaseConfigured();
  const caller = await getCurrentCaller();
  const [compSnap, targetSnap] = await Promise.all([
    getDoc(doc(db, 'complaints', complaintDocId)),
    getDoc(doc(db, 'users', targetOfficerId)),
  ]);
  if (!compSnap.exists()) throw new Error('Complaint not found.');
  if (!targetSnap.exists() || targetSnap.data()?.accountStatus !== 'active') {
    throw new Error('Target officer account not found or inactive.');
  }
  const c = compSnap.data();
  const t = targetSnap.data();
  const newAuthority = String(t.designationName || 'Assigned Authority');

  await updateDoc(compSnap.ref, {
    assignedOfficerId: targetSnap.id,
    assignedOfficerName: String(t.fullName || ''),
    currentAuthority: newAuthority,
    currentDesignationId: String(t.designationId || ''),
    currentEscalationLevel: Number(t.hierarchyLevel || c.currentEscalationLevel || 1),
    status: 'Assigned',
    updatedAt: serverTimestamp(),
  });

  await addDoc(collection(db, 'complaintHistory'), {
    complaintDocId: compSnap.id,
    complaintId: c.complaintId,
    previousStatus: c.status,
    newStatus: 'Assigned',
    remarks: `Forwarded to ${t.fullName} (${newAuthority}): ${remarks.trim()}`,
    actorId: caller.uid,
    actorName: caller.fullName,
    actorRole: caller.role,
    visibility: 'public',
    createdAt: serverTimestamp(),
  });

  await Promise.all([
    writeNotificationSpark({
      userId: targetSnap.id,
      complaintDocId: compSnap.id,
      complaintId: String(c.complaintId),
      title: `Forwarded Complaint: ${c.complaintId}`,
      message: `${caller.fullName} forwarded "${c.title}" to you.`,
      type: 'complaint_assigned',
    }),
    writeNotificationSpark({
      userId: String(c.citizenId),
      complaintDocId: compSnap.id,
      complaintId: String(c.complaintId),
      title: `Complaint Reassigned: ${c.complaintId}`,
      message: `Your complaint has been forwarded to ${newAuthority}.`,
      type: 'status_changed',
    }),
    syncPublicTrackingSpark(compSnap.id),
    writeAuditSpark({
      action: 'complaint.forwarded',
      entityType: 'complaint',
      entityId: compSnap.id,
      actor: caller,
      summary: `Forwarded ${c.complaintId} to ${t.fullName} (${newAuthority})`,
    }),
  ]);
  return { success: true };
}

export async function trackComplaintSpark(complaintId: string): Promise<TrackComplaintResult> {
  const { db } = assertFirebaseConfigured();
  const ref = complaintId.trim().toUpperCase();
  const snap = await getDoc(doc(db, 'publicTracking', ref));
  if (!snap.exists()) {
    throw new Error(`No complaint found with reference number "${ref}".`);
  }
  const d = snap.data();
  return {
    complaintId: String(d.complaintId),
    title: String(d.title || ''),
    categoryName: String(d.categoryName || ''),
    districtName: String(d.districtName || ''),
    mandalName: String(d.mandalName || ''),
    villageName: String(d.villageName || ''),
    wardName: String(d.wardName || ''),
    status: d.status,
    currentAuthority: String(d.currentAuthority || ''),
    currentEscalationLevel: Number(d.currentEscalationLevel || 1),
    resolutionRemarks: d.resolutionRemarks || undefined,
    rejectionReason: d.rejectionReason || undefined,
    createdAt: d.createdAt || null,
    updatedAt: d.updatedAt || null,
    escalationDeadline: d.escalationDeadline || null,
    resolvedAt: d.resolvedAt || null,
    history: Array.isArray(d.history) ? d.history : [],
    escalations: Array.isArray(d.escalations) ? d.escalations : [],
  };
}

/**
 * Idempotent manual/admin-triggered escalation check for Spark Free mode.
 */
export async function runEscalationCheckSpark() {
  const { db } = assertFirebaseConfigured();
  const caller = await getCurrentCaller();
  if (!['admin', 'super_admin'].includes(caller.role)) {
    throw new Error('Only administrators can trigger escalation checks.');
  }

  const now = Date.now();
  const snap = await getDocs(collection(db, 'complaints'));
  const overdueDocs = snap.docs.filter((d) => {
    const data = d.data();
    if (!ACTIVE_OPEN_STATUSES.includes(data.status)) return false;
    const dl = toDate(data.escalationDeadline);
    return dl !== null && dl.getTime() <= now;
  });

  const summary = { checked: overdueDocs.length, escalated: 0, skipped: 0, errors: 0 };

  for (const cDoc of overdueDocs) {
    try {
      const data = cDoc.data();
      const currentLevel = Number(data.currentEscalationLevel || 1);
      const policy = await resolvePolicySpark(String(data.category), String(data.districtId));
      if (!policy) {
        summary.skipped += 1;
        continue;
      }
      const nextStep = policy.steps.find((s) => s.level > currentLevel);
      if (!nextStep) {
        summary.skipped += 1;
        continue;
      }

      const idempotencyKey = `${cDoc.id}_L${currentLevel}_to_L${nextStep.level}`;
      const escRef = doc(db, 'escalations', idempotencyKey);
      const existingEsc = await getDoc(escRef);
      if (existingEsc.exists()) {
        summary.skipped += 1;
        continue;
      }

      const nextOfficer = await findOfficerSpark(nextStep, {
        districtId: String(data.districtId || ''),
        mandalId: String(data.mandalId || ''),
        villageId: String(data.villageId || ''),
        wardId: String(data.wardId || ''),
      });
      const prevAuthority = String(data.currentAuthority || `Level ${currentLevel}`);
      const nextDeadline = Timestamp.fromMillis(Date.now() + nextStep.deadlineDays * 24 * 60 * 60 * 1000);

      await updateDoc(cDoc.ref, {
        assignedOfficerId: nextOfficer?.uid || null,
        assignedOfficerName: nextOfficer?.fullName || null,
        currentAuthority: nextOfficer?.designationName || nextStep.designationName,
        currentDesignationId: nextStep.designationId,
        currentEscalationLevel: nextStep.level,
        status: 'Escalated',
        escalationDeadline: nextDeadline,
        lastEscalatedAt: serverTimestamp(),
        escalationCount: Number(data.escalationCount || 0) + 1,
        updatedAt: serverTimestamp(),
      });

      await setDoc(escRef, {
        complaintDocId: cDoc.id,
        complaintId: data.complaintId,
        fromLevel: currentLevel,
        toLevel: nextStep.level,
        fromOfficerId: data.assignedOfficerId || null,
        fromOfficerName: String(data.assignedOfficerName || 'Unassigned'),
        fromAuthority: prevAuthority,
        toOfficerId: nextOfficer?.uid || null,
        toOfficerName: nextOfficer?.fullName || 'Unassigned (Pending Admin Assignment)',
        toAuthority: nextStep.designationName,
        reason: `Automatic escalation: Resolution deadline expired at Level ${currentLevel} (${prevAuthority}).`,
        policyId: policy.id,
        previousDeadline: data.escalationDeadline || null,
        newDeadline: nextDeadline,
        triggeredBy: 'admin',
        idempotencyKey,
        createdAt: serverTimestamp(),
      });

      await addDoc(collection(db, 'complaintHistory'), {
        complaintDocId: cDoc.id,
        complaintId: data.complaintId,
        previousStatus: data.status,
        newStatus: 'Escalated',
        remarks: `Escalated from Level ${currentLevel} (${prevAuthority}) to Level ${nextStep.level} (${nextStep.designationName}) due to expired deadline.`,
        actorId: caller.uid,
        actorName: 'Escalation Engine',
        actorRole: 'system',
        visibility: 'public',
        createdAt: serverTimestamp(),
      });

      await Promise.all([
        data.status !== 'Escalated' ? adjustPublicStatsSpark({ escalated: 1 }) : Promise.resolve(),
        data.assignedOfficerId
          ? writeNotificationSpark({
              userId: String(data.assignedOfficerId),
              complaintDocId: cDoc.id,
              complaintId: String(data.complaintId),
              title: `Complaint Escalated: ${data.complaintId}`,
              message: `Escalated to ${nextStep.designationName} due to expired deadline.`,
              type: 'complaint_escalated',
            })
          : Promise.resolve(),
        nextOfficer?.uid
          ? writeNotificationSpark({
              userId: nextOfficer.uid,
              complaintDocId: cDoc.id,
              complaintId: String(data.complaintId),
              title: `Escalated Complaint Assigned: ${data.complaintId}`,
              message: `Escalated from ${prevAuthority}. Due in ${nextStep.deadlineDays} days.`,
              type: 'complaint_escalated',
            })
          : Promise.resolve(),
        writeNotificationSpark({
          userId: String(data.citizenId),
          complaintDocId: cDoc.id,
          complaintId: String(data.complaintId),
          title: `Your Complaint Was Escalated: ${data.complaintId}`,
          message: `Escalated to ${nextStep.designationName} (Level ${nextStep.level}) due to expired deadline.`,
          type: 'complaint_escalated',
        }),
        syncPublicTrackingSpark(cDoc.id),
      ]);

      summary.escalated += 1;
    } catch (err) {
      console.error('Escalation error:', err);
      summary.errors += 1;
    }
  }

  return summary;
}

/**
 * Provisions a new Employee or Administrator account in Spark Free mode using a
 * temporary secondary Firebase App so the currently logged-in Admin stays signed in.
 */
export async function createStaffAccountSpark(
  role: Extract<UserRole, 'employee' | 'admin'>,
  input: {
    fullName: string;
    employeeId: string;
    email: string;
    password: string;
    mobileNumber: string;
    designationId?: string;
    departmentId?: string;
    districtId?: string;
    mandalId?: string;
    villageId?: string;
    wardId?: string;
    permissions?: string[];
  }
) {
  const { db } = assertFirebaseConfigured();
  const caller = await getCurrentCaller();
  if (role === 'admin' && caller.role !== 'super_admin') {
    throw new Error('Only Super Administrators can create Administrator accounts.');
  }
  if (role === 'employee' && !['admin', 'super_admin'].includes(caller.role)) {
    throw new Error('Only Administrators can create employee accounts.');
  }

  const [desigSnap, deptName, districtName, mandalName, villageName, wardName] = await Promise.all([
    input.designationId ? getDoc(doc(db, 'designations', input.designationId)) : Promise.resolve(null),
    resolveName('departments', input.departmentId),
    resolveName('districts', input.districtId),
    resolveName('mandals', input.mandalId),
    resolveName('villages', input.villageId),
    resolveName('wards', input.wardId),
  ]);

  const { secondaryApp, secondaryAuth } = createSecondaryAuthApp();
  let newUid = '';
  try {
    const cred = await createUserWithEmailAndPassword(secondaryAuth, input.email, input.password);
    newUid = cred.user.uid;
    await updateProfile(cred.user, { displayName: input.fullName });
    await fbSignOut(secondaryAuth);
  } finally {
    await deleteApp(secondaryApp).catch(() => {});
  }

  const docData: Record<string, any> = {
    uid: newUid,
    role,
    accountStatus: 'active',
    fullName: input.fullName,
    employeeId: input.employeeId,
    email: input.email,
    mobileNumber: input.mobileNumber,
    districtId: input.districtId || '',
    districtName,
    mandalId: input.mandalId || '',
    mandalName,
    villageId: input.villageId || '',
    villageName,
    wardId: input.wardId || '',
    wardName,
    createdBy: caller.uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (role === 'employee') {
    docData.designationId = input.designationId || '';
    docData.designationName = desigSnap?.exists() ? String(desigSnap.data()?.name || '') : '';
    docData.hierarchyLevel = desigSnap?.exists() ? Number(desigSnap.data()?.level || 1) : 1;
    docData.departmentId = input.departmentId || '';
    docData.departmentName = deptName;
  } else {
    docData.permissions = input.permissions || [];
  }

  await setDoc(doc(db, 'users', newUid), docData);

  await writeAuditSpark({
    action: role === 'admin' ? 'admin.created' : 'employee.created',
    entityType: 'user',
    entityId: newUid,
    actor: caller,
    summary: `Provisioned ${role} account for ${input.fullName} (${input.email})`,
  });

  return { uid: newUid, email: input.email };
}

export async function updateStaffAccountSpark(payload: {
  uid: string;
  accountStatus?: 'active' | 'inactive' | 'suspended';
  designationId?: string;
  departmentId?: string;
  districtId?: string;
  mandalId?: string;
  villageId?: string;
  wardId?: string;
  fullName?: string;
  mobileNumber?: string;
}) {
  const { db } = assertFirebaseConfigured();
  const caller = await getCurrentCaller();
  if (!['admin', 'super_admin'].includes(caller.role)) {
    throw new Error('Only administrators can update staff accounts.');
  }
  const updates: Record<string, any> = { updatedAt: serverTimestamp() };
  if (payload.accountStatus) updates.accountStatus = payload.accountStatus;
  if (payload.fullName) updates.fullName = payload.fullName;
  if (payload.mobileNumber) updates.mobileNumber = payload.mobileNumber;
  if (payload.designationId) {
    const dSnap = await getDoc(doc(db, 'designations', payload.designationId));
    if (dSnap.exists()) {
      updates.designationId = payload.designationId;
      updates.designationName = String(dSnap.data()?.name || '');
      updates.hierarchyLevel = Number(dSnap.data()?.level || 1);
    }
  }
  if (payload.departmentId) {
    updates.departmentId = payload.departmentId;
    updates.departmentName = await resolveName('departments', payload.departmentId);
  }
  await updateDoc(doc(db, 'users', payload.uid), updates);
  return { success: true };
}
