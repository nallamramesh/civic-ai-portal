import { onCall, HttpsError } from 'firebase-functions/v2/https';
import { z } from 'zod';
import { auth, db, FieldValue, REGION } from './config';
import { writeAuditLog } from './audit';

async function requireRole(uid: string | undefined, allowed: string[]) {
  if (!uid) throw new HttpsError('unauthenticated', 'Authentication required.');
  const snap = await db.collection('users').doc(uid).get();
  if (!snap.exists || snap.data()?.accountStatus !== 'active') {
    throw new HttpsError('permission-denied', 'Active user profile required.');
  }
  const role = String(snap.data()?.role || '');
  if (!allowed.includes(role)) {
    throw new HttpsError('permission-denied', 'You are not authorized to perform this action.');
  }
  return { uid, ...snap.data()! } as Record<string, any>;
}

const createEmployeeSchema = z.object({
  fullName: z.string().trim().min(2).max(100),
  employeeId: z.string().trim().min(2).max(40),
  email: z.string().trim().email(),
  password: z.string().min(8),
  mobileNumber: z.string().trim().min(10).max(15),
  designationId: z.string().min(1),
  departmentId: z.string().min(1),
  districtId: z.string().min(1),
  mandalId: z.string().optional().default(''),
  villageId: z.string().optional().default(''),
  wardId: z.string().optional().default(''),
});

async function lookupName(col: string, id?: string): Promise<string> {
  if (!id) return '';
  const snap = await db.collection(col).doc(id).get();
  return snap.exists ? String(snap.data()?.name || '') : '';
}

export const createEmployeeAccount = onCall({ region: REGION }, async (request) => {
  const caller = await requireRole(request.auth?.uid, ['admin', 'super_admin']);

  const parsed = createEmployeeSchema.safeParse(request.data);
  if (!parsed.success) {
    throw new HttpsError('invalid-argument', parsed.error.issues[0]?.message || 'Invalid employee data.');
  }
  const input = parsed.data;

  const [desigSnap, deptName, districtName, mandalName, villageName, wardName] = await Promise.all([
    db.collection('designations').doc(input.designationId).get(),
    lookupName('departments', input.departmentId),
    lookupName('districts', input.districtId),
    lookupName('mandals', input.mandalId),
    lookupName('villages', input.villageId),
    lookupName('wards', input.wardId),
  ]);

  if (!desigSnap.exists) {
    throw new HttpsError('invalid-argument', 'Selected designation does not exist.');
  }
  const designationName = String(desigSnap.data()?.name || '');
  const hierarchyLevel = Number(desigSnap.data()?.level || 1);

  const userRecord = await auth.createUser({
    email: input.email,
    password: input.password,
    displayName: input.fullName,
    disabled: false,
  });

  await auth.setCustomUserClaims(userRecord.uid, {
    role: 'employee',
    districtId: input.districtId,
    mandalId: input.mandalId,
    villageId: input.villageId,
    wardId: input.wardId,
    hierarchyLevel,
  });

  await db.collection('users').doc(userRecord.uid).set({
    uid: userRecord.uid,
    role: 'employee',
    accountStatus: 'active',
    fullName: input.fullName,
    employeeId: input.employeeId,
    email: input.email,
    mobileNumber: input.mobileNumber,
    designationId: input.designationId,
    designationName,
    departmentId: input.departmentId,
    departmentName: deptName,
    hierarchyLevel,
    districtId: input.districtId,
    districtName,
    mandalId: input.mandalId,
    mandalName,
    villageId: input.villageId,
    villageName,
    wardId: input.wardId,
    wardName,
    createdBy: caller.uid,
    createdAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
  });

  await writeAuditLog({
    action: 'employee.created',
    entityType: 'user',
    entityId: userRecord.uid,
    actorId: caller.uid,
    actorName: String(caller.fullName || 'Admin'),
    actorRole: String(caller.role),
    summary: `Created employee ${input.fullName} (${designationName})`,
  });

  return { uid: userRecord.uid, email: input.email };
});

const updateEmployeeSchema = z.object({
  uid: z.string().min(1),
  accountStatus: z.enum(['active', 'inactive', 'suspended']).optional(),
  designationId: z.string().optional(),
  departmentId: z.string().optional(),
  districtId: z.string().optional(),
  mandalId: z.string().optional(),
  villageId: z.string().optional(),
  wardId: z.string().optional(),
  fullName: z.string().trim().min(2).max(100).optional(),
  mobileNumber: z.string().trim().min(10).max(15).optional(),
});

export const updateEmployeeAccount = onCall({ region: REGION }, async (request) => {
  const caller = await requireRole(request.auth?.uid, ['admin', 'super_admin']);

  const parsed = updateEmployeeSchema.safeParse(request.data);
  if (!parsed.success) {
    throw new HttpsError('invalid-argument', parsed.error.issues[0]?.message || 'Invalid update payload.');
  }
  const input = parsed.data;
  const userRef = db.collection('users').doc(input.uid);
  const snap = await userRef.get();
  if (!snap.exists) throw new HttpsError('not-found', 'Account not found.');
  const existing = snap.data()!;

  if (existing.role === 'super_admin' && caller.role !== 'super_admin') {
    throw new HttpsError('permission-denied', 'Only a Super Administrator can modify another Super Administrator.');
  }

  const updates: Record<string, any> = { updatedAt: FieldValue.serverTimestamp() };
  if (input.fullName) updates.fullName = input.fullName;
  if (input.mobileNumber) updates.mobileNumber = input.mobileNumber;
  if (input.accountStatus) {
    updates.accountStatus = input.accountStatus;
    await auth.updateUser(input.uid, { disabled: input.accountStatus !== 'active' });
  }
  if (input.designationId) {
    const dSnap = await db.collection('designations').doc(input.designationId).get();
    if (dSnap.exists) {
      updates.designationId = input.designationId;
      updates.designationName = String(dSnap.data()?.name || '');
      updates.hierarchyLevel = Number(dSnap.data()?.level || 1);
    }
  }
  if (input.departmentId) {
    updates.departmentId = input.departmentId;
    updates.departmentName = await lookupName('departments', input.departmentId);
  }
  if (input.districtId !== undefined) {
    updates.districtId = input.districtId;
    updates.districtName = await lookupName('districts', input.districtId);
  }
  if (input.mandalId !== undefined) {
    updates.mandalId = input.mandalId;
    updates.mandalName = await lookupName('mandals', input.mandalId);
  }
  if (input.villageId !== undefined) {
    updates.villageId = input.villageId;
    updates.villageName = await lookupName('villages', input.villageId);
  }
  if (input.wardId !== undefined) {
    updates.wardId = input.wardId;
    updates.wardName = await lookupName('wards', input.wardId);
  }

  await userRef.update(updates);

  const merged = { ...existing, ...updates };
  await auth.setCustomUserClaims(input.uid, {
    role: merged.role,
    districtId: merged.districtId || '',
    mandalId: merged.mandalId || '',
    villageId: merged.villageId || '',
    wardId: merged.wardId || '',
    hierarchyLevel: merged.hierarchyLevel || 1,
  });

  await writeAuditLog({
    action: 'employee.updated',
    entityType: 'user',
    entityId: input.uid,
    actorId: caller.uid,
    actorName: String(caller.fullName || 'Admin'),
    actorRole: String(caller.role),
    summary: `Updated account ${merged.fullName || input.uid}`,
    details: { changedFields: Object.keys(updates) },
  });

  return { success: true };
});

const createAdminSchema = z.object({
  fullName: z.string().trim().min(2).max(100),
  employeeId: z.string().trim().min(2).max(40),
  email: z.string().trim().email(),
  password: z.string().min(10),
  mobileNumber: z.string().trim().min(10).max(15),
  districtId: z.string().optional().default(''),
  permissions: z.array(z.string()).min(1),
});

export const createAdminAccount = onCall({ region: REGION }, async (request) => {
  const caller = await requireRole(request.auth?.uid, ['super_admin']);

  const parsed = createAdminSchema.safeParse(request.data);
  if (!parsed.success) {
    throw new HttpsError('invalid-argument', parsed.error.issues[0]?.message || 'Invalid administrator data.');
  }
  const input = parsed.data;
  const districtName = await lookupName('districts', input.districtId);

  const userRecord = await auth.createUser({
    email: input.email,
    password: input.password,
    displayName: input.fullName,
  });

  await auth.setCustomUserClaims(userRecord.uid, {
    role: 'admin',
    districtId: input.districtId || '',
  });

  await db.collection('users').doc(userRecord.uid).set({
    uid: userRecord.uid,
    role: 'admin',
    accountStatus: 'active',
    fullName: input.fullName,
    employeeId: input.employeeId,
    email: input.email,
    mobileNumber: input.mobileNumber,
    districtId: input.districtId || '',
    districtName,
    mandalId: '',
    villageId: '',
    wardId: '',
    permissions: input.permissions,
    createdBy: caller.uid,
    createdAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
  });

  await writeAuditLog({
    action: 'admin.created',
    entityType: 'user',
    entityId: userRecord.uid,
    actorId: caller.uid,
    actorName: String(caller.fullName || 'Super Admin'),
    actorRole: 'super_admin',
    summary: `Provisioned Administrator account ${input.fullName} (${input.email})`,
  });

  return { uid: userRecord.uid, email: input.email };
});

export const updateRolePermissions = onCall({ region: REGION }, async (request) => {
  const caller = await requireRole(request.auth?.uid, ['super_admin']);
  const role = String(request.data?.role || '');
  const permissions = Array.isArray(request.data?.permissions) ? request.data.permissions.map(String) : [];

  if (!['citizen', 'employee', 'admin'].includes(role)) {
    throw new HttpsError('invalid-argument', 'Invalid role specified.');
  }

  await db.collection('rolePermissions').doc(role).set({
    role,
    permissions,
    updatedBy: caller.uid,
    updatedAt: FieldValue.serverTimestamp(),
  });

  await writeAuditLog({
    action: 'permissions.updated',
    entityType: 'rolePermissions',
    entityId: role,
    actorId: caller.uid,
    actorName: String(caller.fullName || 'Super Admin'),
    actorRole: 'super_admin',
    summary: `Updated permissions for role "${role}"`,
    details: { count: permissions.length },
  });

  return { success: true };
});
