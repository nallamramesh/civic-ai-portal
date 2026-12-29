import { db, FieldValue, messaging } from './config';

export interface CreateNotificationInput {
  userId: string;
  complaintDocId?: string;
  complaintId?: string;
  title: string;
  message: string;
  type:
    | 'complaint_submitted'
    | 'complaint_assigned'
    | 'officer_acknowledged'
    | 'status_changed'
    | 'complaint_escalated'
    | 'complaint_resolved'
    | 'complaint_reopened'
    | 'complaint_rejected'
    | 'system_alert';
}

export async function createNotification(input: CreateNotificationInput): Promise<void> {
  if (!input.userId) return;

  const ref = db.collection('notifications').doc();
  await ref.set({
    notificationId: ref.id,
    userId: input.userId,
    complaintDocId: input.complaintDocId || '',
    complaintId: input.complaintId || '',
    title: input.title,
    message: input.message,
    type: input.type,
    read: false,
    createdAt: FieldValue.serverTimestamp(),
  });

  // Attempt optional FCM push notification if user has registered browser tokens
  try {
    const userSnap = await db.collection('users').doc(input.userId).get();
    const tokens = (userSnap.data()?.fcmTokens as string[] | undefined) || [];
    if (tokens.length > 0) {
      const response = await messaging.sendEachForMulticast({
        tokens,
        notification: {
          title: input.title,
          body: input.message,
        },
        data: {
          complaintId: input.complaintId || '',
          type: input.type,
          url: input.complaintDocId ? `/track?ref=${encodeURIComponent(input.complaintId || '')}` : '/',
        },
      });
      // Clean up invalid tokens
      const invalidTokens: string[] = [];
      response.responses.forEach((resp, idx) => {
        if (!resp.success) {
          const code = resp.error?.code;
          if (
            code === 'messaging/invalid-registration-token' ||
            code === 'messaging/registration-token-not-registered'
          ) {
            invalidTokens.push(tokens[idx]);
          }
        }
      });
      if (invalidTokens.length > 0) {
        await db.collection('users').doc(input.userId).update({
          fcmTokens: tokens.filter((t) => !invalidTokens.includes(t)),
        });
      }
    }
  } catch (err) {
    console.warn('FCM send skipped or failed:', err);
  }
}
