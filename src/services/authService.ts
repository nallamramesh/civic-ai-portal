import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail,
  updateProfile,
} from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { assertFirebaseConfigured } from '@/lib/firebase';
import type { UserProfile } from '@/types';

export interface RegisterCitizenInput {
  fullName: string;
  mobileNumber: string;
  email: string;
  password: string;
  districtId: string;
  districtName?: string;
  mandalId: string;
  mandalName?: string;
  villageId: string;
  villageName?: string;
  wardId: string;
  wardName?: string;
  address: string;
}

export async function registerCitizen(input: RegisterCitizenInput): Promise<UserProfile> {
  const { auth, db } = assertFirebaseConfigured();
  const credential = await createUserWithEmailAndPassword(auth, input.email, input.password);
  const user = credential.user;

  await updateProfile(user, { displayName: input.fullName });

  // Strict citizen creation: no role escalation fields allowed by firestore.rules
  const profile: Omit<UserProfile, 'createdAt' | 'updatedAt'> & {
    createdAt: ReturnType<typeof serverTimestamp>;
    updatedAt: ReturnType<typeof serverTimestamp>;
  } = {
    uid: user.uid,
    role: 'citizen',
    accountStatus: 'active',
    fullName: input.fullName,
    email: input.email,
    mobileNumber: input.mobileNumber,
    districtId: input.districtId,
    districtName: input.districtName || '',
    mandalId: input.mandalId,
    mandalName: input.mandalName || '',
    villageId: input.villageId,
    villageName: input.villageName || '',
    wardId: input.wardId,
    wardName: input.wardName || '',
    address: input.address,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  await setDoc(doc(db, 'users', user.uid), profile);

  return {
    ...profile,
    createdAt: new Date(),
    updatedAt: new Date(),
  };
}

export async function loginWithEmail(email: string, password: string): Promise<UserProfile> {
  const { auth, db } = assertFirebaseConfigured();
  const cred = await signInWithEmailAndPassword(auth, email, password);
  // Refresh token to pick up latest custom claims (role, jurisdiction)
  await cred.user.getIdToken(true);
  const snap = await getDoc(doc(db, 'users', cred.user.uid));
  if (!snap.exists()) {
    await signOut(auth);
    throw new Error('User profile record was not found. Contact the portal administrator.');
  }
  const profile = { uid: snap.id, ...snap.data() } as UserProfile;
  if (profile.accountStatus !== 'active') {
    await signOut(auth);
    throw new Error(`Your account is currently ${profile.accountStatus}. Contact an administrator.`);
  }
  return profile;
}

export async function logoutUser(): Promise<void> {
  const { auth } = assertFirebaseConfigured();
  await signOut(auth);
}

export async function sendResetEmail(email: string): Promise<void> {
  const { auth } = assertFirebaseConfigured();
  await sendPasswordResetEmail(auth, email);
}

export async function fetchUserProfile(uid: string): Promise<UserProfile | null> {
  const { db } = assertFirebaseConfigured();
  const snap = await getDoc(doc(db, 'users', uid));
  if (!snap.exists()) return null;
  return { uid: snap.id, ...snap.data() } as UserProfile;
}

export async function updateOwnProfile(
  uid: string,
  updates: Partial<
    Pick<
      UserProfile,
      | 'fullName'
      | 'mobileNumber'
      | 'districtId'
      | 'districtName'
      | 'mandalId'
      | 'mandalName'
      | 'villageId'
      | 'villageName'
      | 'wardId'
      | 'wardName'
      | 'address'
    >
  >
): Promise<void> {
  const { db, auth } = assertFirebaseConfigured();
  await updateDoc(doc(db, 'users', uid), {
    ...updates,
    updatedAt: serverTimestamp(),
  });
  if (auth.currentUser && updates.fullName) {
    await updateProfile(auth.currentUser, { displayName: updates.fullName });
  }
}
