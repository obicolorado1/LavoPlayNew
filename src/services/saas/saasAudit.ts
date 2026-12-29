import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { db, makeId } from '../../lib/firebase';
import { clampStr } from '../../lib/format';
import { type AuditLogEntry } from '../../types/domain';

export async function logAuditEvent(params: {
  stationId: string;
  actorId: string;
  actorName: string;
  category: AuditLogEntry['category'];
  action: string;
  summary: string;
}): Promise<void> {
  try {
    const id = makeId('aud');
    await setDoc(doc(db, 'stations', params.stationId, 'auditLogs', id), {
      action: clampStr(params.action, 60),
      category: params.category,
      summary: clampStr(params.summary, 320),
      actorId: params.actorId,
      actorName: clampStr(params.actorName, 100),
      createdAtMs: Date.now(),
      createdAt: serverTimestamp(),
    });
  } catch {
    // Audit logging should never crash user-facing operations
  }
}
