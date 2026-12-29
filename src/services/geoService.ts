import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { assertFirebaseConfigured, isFirebaseConfigured } from '@/lib/firebase';
import type {
  ComplaintCategory,
  Department,
  Designation,
  District,
  Mandal,
  Village,
  Ward,
} from '@/types';

async function fetchCollection<T>(colName: string, orderField = 'name'): Promise<T[]> {
  if (!isFirebaseConfigured) return [];
  const { db } = assertFirebaseConfigured();
  const q = query(collection(db, colName), orderBy(orderField, 'asc'));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as T);
}

export const listDistricts = () => fetchCollection<District>('districts', 'name');
export const listDepartments = () => fetchCollection<Department>('departments', 'name');
export const listDesignations = () => fetchCollection<Designation>('designations', 'level');
export const listCategories = () => fetchCollection<ComplaintCategory>('complaintCategories', 'name');

export async function listMandals(districtId?: string): Promise<Mandal[]> {
  if (!isFirebaseConfigured) return [];
  const { db } = assertFirebaseConfigured();
  const q = districtId
    ? query(collection(db, 'mandals'), where('districtId', '==', districtId), orderBy('name', 'asc'))
    : query(collection(db, 'mandals'), orderBy('name', 'asc'));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Mandal);
}

export async function listVillages(mandalId?: string): Promise<Village[]> {
  if (!isFirebaseConfigured) return [];
  const { db } = assertFirebaseConfigured();
  const q = mandalId
    ? query(collection(db, 'villages'), where('mandalId', '==', mandalId), orderBy('name', 'asc'))
    : query(collection(db, 'villages'), orderBy('name', 'asc'));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Village);
}

export async function listWards(villageId?: string): Promise<Ward[]> {
  if (!isFirebaseConfigured) return [];
  const { db } = assertFirebaseConfigured();
  const q = villageId
    ? query(collection(db, 'wards'), where('villageId', '==', villageId), orderBy('number', 'asc'))
    : query(collection(db, 'wards'), orderBy('number', 'asc'));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Ward);
}

export async function createDistrict(data: Omit<District, 'id' | 'createdAt'>) {
  const { db } = assertFirebaseConfigured();
  return addDoc(collection(db, 'districts'), { ...data, createdAt: serverTimestamp() });
}
export async function createMandal(data: Omit<Mandal, 'id' | 'createdAt'>) {
  const { db } = assertFirebaseConfigured();
  return addDoc(collection(db, 'mandals'), { ...data, createdAt: serverTimestamp() });
}
export async function createVillage(data: Omit<Village, 'id' | 'createdAt'>) {
  const { db } = assertFirebaseConfigured();
  return addDoc(collection(db, 'villages'), { ...data, createdAt: serverTimestamp() });
}
export async function createWard(data: Omit<Ward, 'id' | 'createdAt'>) {
  const { db } = assertFirebaseConfigured();
  return addDoc(collection(db, 'wards'), { ...data, createdAt: serverTimestamp() });
}

export async function createDepartment(data: Omit<Department, 'id' | 'createdAt'>) {
  const { db } = assertFirebaseConfigured();
  return addDoc(collection(db, 'departments'), { ...data, createdAt: serverTimestamp() });
}
export async function createDesignation(data: Omit<Designation, 'id' | 'createdAt'>) {
  const { db } = assertFirebaseConfigured();
  return addDoc(collection(db, 'designations'), { ...data, createdAt: serverTimestamp() });
}
export async function createCategory(data: Omit<ComplaintCategory, 'id' | 'createdAt'>) {
  const { db } = assertFirebaseConfigured();
  return addDoc(collection(db, 'complaintCategories'), { ...data, createdAt: serverTimestamp() });
}

export async function toggleEntityActive(collectionName: string, id: string, active: boolean) {
  const { db } = assertFirebaseConfigured();
  await updateDoc(doc(db, collectionName, id), { active });
}

export async function deleteConfigDoc(collectionName: string, id: string) {
  const { db } = assertFirebaseConfigured();
  await deleteDoc(doc(db, collectionName, id));
}
