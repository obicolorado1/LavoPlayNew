import {
  doc,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { db, handleFirestoreError, makeId, OperationType } from '../lib/firebase';
import { clampStr } from '../lib/format';

export async function sendInternalMessage(params: {
  stationId: string;
  text: string;
  senderId: string;
  senderName: string;
  senderRole: 'OWNER' | 'MANAGER';
}): Promise<void> {
  const clean = clampStr(params.text, 1500);
  if (!clean) return;
  const id = makeId('msg');
  try {
    await setDoc(doc(db, 'stations', params.stationId, 'internalMessages', id), {
      text: clean,
      senderId: params.senderId,
      senderName: clampStr(params.senderName, 100),
      senderRole: params.senderRole,
      createdAtMs: Date.now(),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.CREATE,
      `stations/${params.stationId}/internalMessages/${id}`,
    );
  }
}

export async function sendSupportMessage(params: {
  stationId: string;
  stationName: string;
  ownerId: string;
  ownerName: string;
  text: string;
  senderId: string;
  senderName: string;
  senderRole: 'OWNER' | 'MANAGER' | 'WEBMASTER';
}): Promise<void> {
  const clean = clampStr(params.text, 1500);
  if (!clean) return;
  const threadRef = doc(db, 'supportThreads', params.stationId);
  const msgId = makeId('smsg');
  const msgRef = doc(db, 'supportThreads', params.stationId, 'messages', msgId);
  const nowMs = Date.now();
  const isFromWebmaster = params.senderRole === 'WEBMASTER';

  try {
    await runTransaction(db, async (tx) => {
      const threadSnap = await tx.get(threadRef);
      if (!threadSnap.exists()) {
        tx.set(threadRef, {
          stationId: params.stationId,
          stationName: clampStr(params.stationName, 120),
          ownerId: params.ownerId,
          ownerName: clampStr(params.ownerName, 100),
          status: 'OPEN',
          lastMessage: clampStr(clean, 300),
          lastSenderRole: params.senderRole,
          lastMessageAtMs: nowMs,
          unreadForAdmin: isFromWebmaster ? 0 : 1,
          unreadForStation: isFromWebmaster ? 1 : 0,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else {
        const d = threadSnap.data();
        tx.update(threadRef, {
          status: isFromWebmaster ? d.status || 'OPEN' : 'OPEN',
          lastMessage: clampStr(clean, 300),
          lastSenderRole: params.senderRole,
          lastMessageAtMs: nowMs,
          unreadForAdmin: isFromWebmaster
            ? 0
            : Math.min(10000, Number(d.unreadForAdmin ?? 0) + 1),
          unreadForStation: isFromWebmaster
            ? Math.min(10000, Number(d.unreadForStation ?? 0) + 1)
            : 0,
          updatedAt: serverTimestamp(),
        });
      }

      tx.set(msgRef, {
        text: clean,
        senderId: params.senderId,
        senderName: clampStr(params.senderName, 100),
        senderRole: params.senderRole,
        createdAtMs: nowMs,
        createdAt: serverTimestamp(),
      });
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `supportThreads/${params.stationId}`);
  }
}

export async function markSupportRead(
  stationId: string,
  viewer: 'station' | 'admin',
): Promise<void> {
  try {
    await updateDoc(doc(db, 'supportThreads', stationId), {
      ...(viewer === 'admin' ? { unreadForAdmin: 0 } : { unreadForStation: 0 }),
      updatedAt: serverTimestamp(),
    });
  } catch {
    // Non-blocking if thread doesn't exist yet
  }
}

export async function setSupportThreadStatus(
  stationId: string,
  status: 'OPEN' | 'RESOLVED',
): Promise<void> {
  try {
    await updateDoc(doc(db, 'supportThreads', stationId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `supportThreads/${stationId}`);
  }
}
