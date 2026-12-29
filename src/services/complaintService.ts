import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  where,
} from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { assertFirebaseConfigured, IS_SPARK_FREE_MODE, isFirebaseConfigured } from '@/lib/firebase';
import { sanitizeFileName, validateUploadFile } from '@/lib/utils';
import {
  encodeAttachmentsForSpark,
  forwardComplaintSpark,
  reopenComplaintSpark,
  submitComplaintSpark,
  trackComplaintSpark,
  updateComplaintStatusSpark,
} from './sparkBackend';
import type {
  Attachment,
  Complaint,
  ComplaintHistoryEntry,
  EscalationRecord,
  PublicPortalStats,
  TrackComplaintResult,
  UserProfile,
} from '@/types';

const ZERO_STATS: PublicPortalStats = {
  totalComplaints: 0,
  resolvedComplaints: 0,
  pendingComplaints: 0,
  underInvestigation: 0,
  escalatedComplaints: 0,
};

/**
 * Fetches real aggregate portal statistics from publicStats/summary.
 * Never returns fabricated numbers.
 */
export async function fetchPublicStats(): Promise<PublicPortalStats> {
  if (!isFirebaseConfigured) return ZERO_STATS;
  try {
    const { db } = assertFirebaseConfigured();
    const snap = await getDoc(doc(db, 'publicStats', 'summary'));
    if (!snap.exists()) return ZERO_STATS;
    const d = snap.data();
    return {
      totalComplaints: Number(d.totalComplaints || 0),
      resolvedComplaints: Number(d.resolvedComplaints || 0),
      pendingComplaints: Number(d.pendingComplaints || 0),
      underInvestigation: Number(d.underInvestigation || 0),
      escalatedComplaints: Number(d.escalatedComplaints || 0),
    };
  } catch {
    return ZERO_STATS;
  }
}

export async function uploadAttachments(
  files: File[],
  scope: 'staging' | 'action',
  ownerOrComplaintId: string,
  kind: Attachment['kind'],
  uploadedBy: string
): Promise<Attachment[]> {
  if (IS_SPARK_FREE_MODE) {
    return encodeAttachmentsForSpark(files, kind, uploadedBy);
  }

  const { storage } = assertFirebaseConfigured();
  const uploaded: Attachment[] = [];

  for (const file of files) {
    const validationErr = validateUploadFile(
      file,
      kind === 'photo' || kind === 'action_photo' ? 'photo' : 'document'
    );
    if (validationErr) throw new Error(validationErr);

    const unique = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}_${sanitizeFileName(file.name)}`;
    const storagePath =
      scope === 'staging'
        ? `complaints/staging/${ownerOrComplaintId}/${unique}`
        : `actions/${ownerOrComplaintId}/${unique}`;

    const storageRef = ref(storage, storagePath);
    const snapshot = await uploadBytes(storageRef, file, { contentType: file.type });
    const url = await getDownloadURL(snapshot.ref);

    uploaded.push({
      id: unique,
      name: file.name,
      url,
      path: storagePath,
      contentType: file.type,
      size: file.size,
      kind,
      uploadedBy,
      uploadedAt: new Date().toISOString(),
    });
  }

  return uploaded;
}

export interface SubmitComplaintPayload {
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
}

export async function submitComplaintViaFunction(payload: SubmitComplaintPayload) {
  if (IS_SPARK_FREE_MODE) {
    return submitComplaintSpark(payload);
  }

  const { functions } = assertFirebaseConfigured();
  const callable = httpsCallable<
    SubmitComplaintPayload,
    {
      id: string;
      complaintId: string;
      status: string;
      currentAuthority: string;
      assignedOfficerName: string | null;
      escalationDeadline: string;
    }
  >(functions, 'submitComplaint');
  const res = await callable(payload);
  return res.data;
}

export async function listCitizenComplaints(citizenId: string): Promise<Complaint[]> {
  if (!isFirebaseConfigured) return [];
  const { db } = assertFirebaseConfigured();
  const q = query(
    collection(db, 'complaints'),
    where('citizenId', '==', citizenId),
    orderBy('createdAt', 'desc')
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Complaint);
}

export async function listOfficerComplaints(officer: UserProfile): Promise<Complaint[]> {
  if (!isFirebaseConfigured) return [];
  const { db } = assertFirebaseConfigured();
  const assignedQ = query(
    collection(db, 'complaints'),
    where('assignedOfficerId', '==', officer.uid),
    orderBy('createdAt', 'desc')
  );

  const docsMap = new Map<string, Complaint>();
  const assignedSnap = await getDocs(assignedQ);
  assignedSnap.docs.forEach((d) => docsMap.set(d.id, { id: d.id, ...d.data() } as Complaint));

  try {
    let geoField: string | null = null;
    let geoVal = '';
    if (officer.hierarchyLevel === 1 && officer.wardId) {
      geoField = 'wardId';
      geoVal = officer.wardId;
    } else if (officer.hierarchyLevel === 2 && officer.villageId) {
      geoField = 'villageId';
      geoVal = officer.villageId;
    } else if (officer.hierarchyLevel === 3 && officer.mandalId) {
      geoField = 'mandalId';
      geoVal = officer.mandalId;
    } else if ((officer.hierarchyLevel || 0) >= 4 && officer.districtId) {
      geoField = 'districtId';
      geoVal = officer.districtId;
    }
    if (geoField && geoVal) {
      const geoQ = query(
        collection(db, 'complaints'),
        where(geoField, '==', geoVal),
        orderBy('createdAt', 'desc')
      );
      const geoSnap = await getDocs(geoQ);
      geoSnap.docs.forEach((d) => docsMap.set(d.id, { id: d.id, ...d.data() } as Complaint));
    }
  } catch {
    // Fallback gracefully to assigned complaints if composite index is still building
  }

  return Array.from(docsMap.values());
}

export async function listAllComplaints(): Promise<Complaint[]> {
  if (!isFirebaseConfigured) return [];
  const { db } = assertFirebaseConfigured();
  const q = query(collection(db, 'complaints'), orderBy('createdAt', 'desc'));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Complaint);
}

export async function fetchComplaintById(docId: string): Promise<Complaint | null> {
  if (!isFirebaseConfigured) return null;
  const { db } = assertFirebaseConfigured();
  const snap = await getDoc(doc(db, 'complaints', docId));
  if (!snap.exists()) return null;
  return { id: snap.id, ...snap.data() } as Complaint;
}

export async function fetchComplaintHistory(
  complaintDocId: string,
  includeInternal: boolean
): Promise<ComplaintHistoryEntry[]> {
  if (!isFirebaseConfigured) return [];
  const { db } = assertFirebaseConfigured();
  const q = includeInternal
    ? query(
        collection(db, 'complaintHistory'),
        where('complaintDocId', '==', complaintDocId),
        orderBy('createdAt', 'asc')
      )
    : query(
        collection(db, 'complaintHistory'),
        where('complaintDocId', '==', complaintDocId),
        where('visibility', '==', 'public'),
        orderBy('createdAt', 'asc')
      );
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as ComplaintHistoryEntry);
}

export async function fetchComplaintEscalations(complaintDocId: string): Promise<EscalationRecord[]> {
  if (!isFirebaseConfigured) return [];
  const { db } = assertFirebaseConfigured();
  const q = query(
    collection(db, 'escalations'),
    where('complaintDocId', '==', complaintDocId),
    orderBy('createdAt', 'asc')
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as EscalationRecord);
}

export async function updateComplaintStatusViaFunction(payload: {
  complaintDocId: string;
  status: string;
  remarks: string;
  visibility: 'public' | 'internal';
  rejectionReason?: string;
  attachments?: Attachment[];
}) {
  if (IS_SPARK_FREE_MODE) {
    return updateComplaintStatusSpark(payload);
  }
  const { functions } = assertFirebaseConfigured();
  const callable = httpsCallable(functions, 'updateComplaintStatus');
  const res = await callable(payload);
  return res.data;
}

export async function reopenComplaintViaFunction(complaintDocId: string, reason: string) {
  if (IS_SPARK_FREE_MODE) {
    return reopenComplaintSpark(complaintDocId, reason);
  }
  const { functions } = assertFirebaseConfigured();
  const callable = httpsCallable(functions, 'reopenComplaint');
  const res = await callable({ complaintDocId, reason });
  return res.data;
}

export async function forwardComplaintViaFunction(
  complaintDocId: string,
  targetOfficerId: string,
  remarks: string
) {
  if (IS_SPARK_FREE_MODE) {
    return forwardComplaintSpark(complaintDocId, targetOfficerId, remarks);
  }
  const { functions } = assertFirebaseConfigured();
  const callable = httpsCallable(functions, 'forwardComplaint');
  const res = await callable({ complaintDocId, targetOfficerId, remarks });
  return res.data;
}

export async function trackComplaintPublicly(complaintId: string): Promise<TrackComplaintResult> {
  if (IS_SPARK_FREE_MODE) {
    return trackComplaintSpark(complaintId);
  }
  const { functions } = assertFirebaseConfigured();
  const callable = httpsCallable<{ complaintId: string }, TrackComplaintResult>(
    functions,
    'trackComplaint'
  );
  const res = await callable({ complaintId: complaintId.trim().toUpperCase() });
  return res.data;
}

export async function submitContactMessage(data: {
  name: string;
  email: string;
  subject: string;
  message: string;
}) {
  const { db } = assertFirebaseConfigured();
  await addDoc(collection(db, 'contactMessages'), {
    ...data,
    createdAt: serverTimestamp(),
  });
}
