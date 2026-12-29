import { doc, runTransaction, serverTimestamp, updateDoc } from 'firebase/firestore';
import { db, handleFirestoreError, makeId, OperationType } from '../../lib/firebase';
import { clampStr } from '../../lib/format';
import { type PriorityLevel, type WashOrder } from '../../types/domain';
import { describeQueueSwap } from '../queueService';

export async function updateOrderPriority(
  stationId: string,
  orderId: string,
  priority: PriorityLevel,
  reason: string,
  userId: string,
  userName: string,
): Promise<void> {
  try {
    await runTransaction(db, async (tx) => {
      const ref = doc(db, 'stations', stationId, 'washOrders', orderId);
      const snap = await tx.get(ref);
      if (!snap.exists()) throw new Error('Commande introuvable.');
      const prev = snap.data().priority;
      tx.update(ref, {
        priority,
        priorityReason: clampStr(reason, 240),
        updatedAt: serverTimestamp(),
      });
      tx.set(doc(db, 'stations', stationId, 'washOrders', orderId, 'events', makeId('evt')), {
        eventType: 'PRIORITY_CHANGED',
        previousStatus: snap.data().status,
        newStatus: snap.data().status,
        description: `Priorité : ${prev} → ${priority}${reason ? ` (${reason})` : ''}`,
        performedBy: userId,
        performedByName: clampStr(userName, 100),
        createdAt: serverTimestamp(),
      });
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `stations/${stationId}/washOrders/${orderId}`);
  }
}

export async function swapQueueOrder(
  stationId: string,
  orderA: WashOrder,
  orderB: WashOrder,
  actor: { userId: string; userName: string },
): Promise<void> {
  try {
    await runTransaction(db, async (tx) => {
      const refA = doc(db, 'stations', stationId, 'washOrders', orderA.id);
      const refB = doc(db, 'stations', stationId, 'washOrders', orderB.id);
      const [snapA, snapB] = await Promise.all([tx.get(refA), tx.get(refB)]);
      if (!snapA.exists() || !snapB.exists()) return;
      const seqA = Number(snapA.data().queueSequence);
      const seqB = Number(snapB.data().queueSequence);
      tx.update(refA, { queueSequence: seqB, updatedAt: serverTimestamp() });
      tx.update(refB, { queueSequence: seqA, updatedAt: serverTimestamp() });
      // Historisation du réordonnancement manuel (§7.6 / Phase 4 — A5) :
      // un événement par commande, dans la même transaction que l'échange.
      const [descA, descB] = describeQueueSwap(
        {
          ticketNumber: String(snapA.data().ticketNumber ?? orderA.ticketNumber),
          queueSequence: seqA,
        },
        {
          ticketNumber: String(snapB.data().ticketNumber ?? orderB.ticketNumber),
          queueSequence: seqB,
        },
      );
      const writeEvent = (orderId: string, status: unknown, description: string) =>
        tx.set(
          doc(db, 'stations', stationId, 'washOrders', orderId, 'events', makeId('evt')),
          {
            eventType: 'QUEUE_REORDERED',
            previousStatus: String(status ?? ''),
            newStatus: String(status ?? ''),
            description: clampStr(description, 320),
            performedBy: actor.userId,
            performedByName: clampStr(actor.userName, 100),
            createdAt: serverTimestamp(),
          },
        );
      writeEvent(orderA.id, snapA.data().status, descA);
      writeEvent(orderB.id, snapB.data().status, descB);
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `stations/${stationId}/washOrders`);
  }
}

export async function updateOrderNotes(
  stationId: string,
  orderId: string,
  notes: string,
): Promise<void> {
  try {
    await updateDoc(doc(db, 'stations', stationId, 'washOrders', orderId), {
      notes: clampStr(notes, 400),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `stations/${stationId}/washOrders/${orderId}`);
  }
}
