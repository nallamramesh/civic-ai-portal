import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { assertFirebaseConfigured, IS_SPARK_FREE_MODE, isFirebaseConfigured } from '@/lib/firebase';
import {
  createStaffAccountSpark,
  runEscalationCheckSpark,
  updateStaffAccountSpark,
} from './sparkBackend';
import type {
  AuditLog,
  EscalationPolicy,
  RolePermissionConfig,
  SystemSettings,
  UserProfile,
  UserRole,
} from '@/types';

export async function listEmployees(): Promise<UserProfile[]> {
  if (!isFirebaseConfigured) return [];
  const { db } = assertFirebaseConfigured();
  const q = query(collection(db, 'users'), where('role', '==', 'employee'));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ uid: d.id, ...d.data() }) as UserProfile);
}

export async function listAdmins(): Promise<UserProfile[]> {
  if (!isFirebaseConfigured) return [];
  const { db } = assertFirebaseConfigured();
  const q = query(collection(db, 'users'), where('role', 'in', ['admin', 'super_admin']));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ uid: d.id, ...d.data() }) as UserProfile);
}

export async function createEmployeeViaFunction(payload: {
  fullName: string;
  employeeId: string;
  email: string;
  password: string;
  mobileNumber: string;
  designationId: string;
  departmentId: string;
  districtId: string;
  mandalId?: string;
  villageId?: string;
  wardId?: string;
}) {
  if (IS_SPARK_FREE_MODE) {
    return createStaffAccountSpark('employee', payload);
  }
  const { functions } = assertFirebaseConfigured();
  const callable = httpsCallable(functions, 'createEmployeeAccount');
  const res = await callable(payload);
  return res.data;
}

export async function updateEmployeeViaFunction(payload: {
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
  if (IS_SPARK_FREE_MODE) {
    return updateStaffAccountSpark(payload);
  }
  const { functions } = assertFirebaseConfigured();
  const callable = httpsCallable(functions, 'updateEmployeeAccount');
  const res = await callable(payload);
  return res.data;
}

export async function createAdminViaFunction(payload: {
  fullName: string;
  employeeId: string;
  email: string;
  password: string;
  mobileNumber: string;
  districtId?: string;
  permissions: string[];
}) {
  if (IS_SPARK_FREE_MODE) {
    return createStaffAccountSpark('admin', payload);
  }
  const { functions } = assertFirebaseConfigured();
  const callable = httpsCallable(functions, 'createAdminAccount');
  const res = await callable(payload);
  return res.data;
}

export async function listEscalationPolicies(): Promise<EscalationPolicy[]> {
  if (!isFirebaseConfigured) return [];
  const { db } = assertFirebaseConfigured();
  const snap = await getDocs(collection(db, 'escalationPolicies'));
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as EscalationPolicy);
}

export async function saveEscalationPolicy(
  policy: Omit<EscalationPolicy, 'id' | 'createdAt' | 'updatedAt'>,
  existingId?: string
) {
  const { db } = assertFirebaseConfigured();
  if (existingId) {
    await updateDoc(doc(db, 'escalationPolicies', existingId), {
      ...policy,
      updatedAt: serverTimestamp(),
    });
    return existingId;
  }
  const ref = await addDoc(collection(db, 'escalationPolicies'), {
    ...policy,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return ref.id;
}

export async function triggerManualEscalationCheck() {
  if (IS_SPARK_FREE_MODE) {
    return runEscalationCheckSpark();
  }
  const { functions } = assertFirebaseConfigured();
  const callable = httpsCallable<
    undefined,
    { checked: number; escalated: number; skipped: number; errors: number }
  >(functions, 'runEscalationCheck');
  const res = await callable();
  return res.data;
}

export async function listAuditLogs(max = 100): Promise<AuditLog[]> {
  if (!isFirebaseConfigured) return [];
  const { db } = assertFirebaseConfigured();
  const q = query(collection(db, 'auditLogs'), orderBy('createdAt', 'desc'), limit(max));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as AuditLog);
}

export async function fetchSystemSettings(): Promise<SystemSettings | null> {
  if (!isFirebaseConfigured) return null;
  const { db } = assertFirebaseConfigured();
  const snap = await getDoc(doc(db, 'systemSettings', 'global'));
  if (!snap.exists()) return null;
  return { id: snap.id, ...snap.data() } as SystemSettings;
}

export async function saveSystemSettings(settings: Partial<SystemSettings>, updatedBy: string) {
  const { db } = assertFirebaseConfigured();
  await setDoc(
    doc(db, 'systemSettings', 'global'),
    {
      ...settings,
      id: 'global',
      updatedBy,
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );
}

export async function fetchRolePermissions(): Promise<RolePermissionConfig[]> {
  if (!isFirebaseConfigured) return [];
  const { db } = assertFirebaseConfigured();
  const snap = await getDocs(collection(db, 'rolePermissions'));
  return snap.docs.map((d) => ({ role: d.id as UserRole, ...d.data() }) as RolePermissionConfig);
}

export async function saveRolePermissionsViaFunction(role: UserRole, permissions: string[]) {
  if (IS_SPARK_FREE_MODE) {
    const { db, auth } = assertFirebaseConfigured();
    await setDoc(doc(db, 'rolePermissions', role), {
      role,
      permissions,
      updatedBy: auth.currentUser?.uid || 'super_admin',
      updatedAt: serverTimestamp(),
    });
    return;
  }
  const { functions } = assertFirebaseConfigured();
  const callable = httpsCallable(functions, 'updateRolePermissions');
  await callable({ role, permissions });
}
