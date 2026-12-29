import {
  collection,
  doc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  updateDoc,
  where,
  writeBatch,
  arrayUnion,
} from 'firebase/firestore';
import { getMessaging, getToken, isSupported } from 'firebase/messaging';
import {
  assertFirebaseConfigured,
  FCM_VAPID_KEY,
  getFirebasePublicConfig,
  isFirebaseConfigured,
} from '@/lib/firebase';
import type { AppNotification } from '@/types';

export function subscribeToNotifications(
  userId: string,
  callback: (items: AppNotification[]) => void
): () => void {
  if (!isFirebaseConfigured || !userId) {
    callback([]);
    return () => {};
  }
  const { db } = assertFirebaseConfigured();
  const q = query(
    collection(db, 'notifications'),
    where('userId', '==', userId),
    orderBy('createdAt', 'desc')
  );
  return onSnapshot(
    q,
    (snap) => {
      callback(snap.docs.map((d) => ({ id: d.id, ...d.data() }) as AppNotification));
    },
    (err) => {
      console.warn('Notification subscription error:', err.message);
      callback([]);
    }
  );
}

export async function markNotificationRead(notificationId: string): Promise<void> {
  const { db } = assertFirebaseConfigured();
  await updateDoc(doc(db, 'notifications', notificationId), { read: true });
}

export async function markAllNotificationsRead(userId: string): Promise<void> {
  const { db } = assertFirebaseConfigured();
  const q = query(
    collection(db, 'notifications'),
    where('userId', '==', userId),
    where('read', '==', false)
  );
  const snap = await getDocs(q);
  if (snap.empty) return;
  const batch = writeBatch(db);
  snap.docs.forEach((d) => batch.update(d.ref, { read: true }));
  await batch.commit();
}

export async function registerBrowserPushNotifications(userId: string): Promise<{ ok: boolean; message: string }> {
  if (!isFirebaseConfigured) {
    return { ok: false, message: 'Firebase is not configured.' };
  }
  if (!FCM_VAPID_KEY) {
    return {
      ok: false,
      message: 'Browser push requires VITE_FIREBASE_VAPID_KEY in .env (in-app notifications remain active).',
    };
  }
  const supported = await isSupported().catch(() => false);
  if (!supported || typeof Notification === 'undefined' || !('serviceWorker' in navigator)) {
    return { ok: false, message: 'Push notifications are not supported by this browser.' };
  }

  const permission = await Notification.requestPermission();
  if (permission !== 'granted') {
    return { ok: false, message: 'Notification permission was denied in the browser.' };
  }

  const { app, db } = assertFirebaseConfigured();
  const reg = await navigator.serviceWorker.register('/firebase-messaging-sw.js');
  if (reg.active) {
    reg.active.postMessage({ type: 'INIT_FIREBASE_CONFIG', config: getFirebasePublicConfig() });
  }
  const messaging = getMessaging(app);
  const token = await getToken(messaging, {
    vapidKey: FCM_VAPID_KEY,
    serviceWorkerRegistration: reg,
  });

  if (!token) {
    return { ok: false, message: 'Could not retrieve a push registration token.' };
  }

  await updateDoc(doc(db, 'users', userId), {
    fcmTokens: arrayUnion(token),
  });

  return { ok: true, message: 'Browser push notifications enabled.' };
}
