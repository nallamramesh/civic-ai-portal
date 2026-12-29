import { db, FieldValue } from './config';

export async function writeAuditLog(params: {
  action: string;
  entityType: string;
  entityId: string;
  actorId: string;
  actorName: string;
  actorRole: string;
  summary: string;
  details?: Record<string, unknown>;
}) {
  await db.collection('auditLogs').add({
    ...params,
    createdAt: FieldValue.serverTimestamp(),
  });
}
