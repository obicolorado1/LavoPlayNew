import { doc, runTransaction, serverTimestamp } from 'firebase/firestore';
import { db, handleFirestoreError, makeId, OperationType } from '../../lib/firebase';
import { clampStr, getDayKey } from '../../lib/format';
import { type WashOrder, type WashOrderStatus } from '../../types/domain';
import { canTransition } from '../washWorkflowService';

export async function transitionWashOrderAtomic(params: {
  stationId: string;
  orderId: string;
  targetStatus: WashOrderStatus;
  userId: string;
  userName: string;
  note?: string | undefined;
}): Promise<void> {
  const orderRef = doc(db, 'stations', params.stationId, 'washOrders', params.orderId);
  const eventRef = doc(
    db,
    'stations',
    params.stationId,
    'washOrders',
    params.orderId,
    'events',
    makeId('evt'),
  );
  const nowMs = Date.now();

  try {
    await runTransaction(db, async (tx) => {
      const orderSnap = await tx.get(orderRef);
      if (!orderSnap.exists()) throw new Error('Commande introuvable.');
      const order = orderSnap.data() as WashOrder;

      if (!canTransition(order.status, params.targetStatus)) {
        throw new Error(`Transition interdite : ${order.status} → ${params.targetStatus}`);
      }

      const bayId = order.activeBayId || '';
      const assignmentId = order.activeAssignmentId || '';
      const workerIds = order.activeWorkerIds ?? [];

      const baySnap = bayId
        ? await tx.get(doc(db, 'stations', params.stationId, 'bays', bayId))
        : null;
      const workerSnaps = await Promise.all(
        workerIds.map((wid) => tx.get(doc(db, 'stations', params.stationId, 'employees', wid))),
      );
      const assignmentSnap = assignmentId
        ? await tx.get(doc(db, 'stations', params.stationId, 'assignments', assignmentId))
        : null;

      const orderPatch: Record<string, unknown> = {
        status: params.targetStatus,
        updatedAt: serverTimestamp(),
      };

      if (params.targetStatus === 'IN_PROGRESS') {
        const startedAtMs = order.startedAtMs && order.startedAtMs > 0 ? order.startedAtMs : nowMs;
        orderPatch.startedAtMs = startedAtMs;
        // La note de démarrage n'écrit pas qualityNote (réservé au contrôle
        // qualité ; les règles WASHER n'autorisent pas ce champ au démarrage).
        // Elle reste consignée dans l'événement de transition ci-dessous.

        if (baySnap?.exists()) {
          tx.update(baySnap.ref, {
            status: 'OCCUPIED',
            startedAtMs,
            updatedAt: serverTimestamp(),
          });
        }
        if (assignmentId) {
          tx.update(doc(db, 'stations', params.stationId, 'assignments', assignmentId), {
            startedAtMs,
            updatedAt: serverTimestamp(),
          });
        }
      }

      if (params.targetStatus === 'QUALITY_CHECK') {
        orderPatch.qualityCheckAtMs = nowMs;
        if (order.startedAtMs && order.startedAtMs > 0) {
          orderPatch.actualDurationMinutes = Math.max(
            1,
            Math.round((nowMs - order.startedAtMs) / 60000),
          );
        }
      }

      if (params.targetStatus === 'READY_FOR_PICKUP') {
        orderPatch.completedAtMs = nowMs;
        if (params.note) orderPatch.qualityNote = clampStr(params.note, 300);
        // Release bay and workers when vehicle is finished and waiting for pickup
        if (baySnap?.exists() && baySnap.data().currentWashOrderId === params.orderId) {
          tx.update(baySnap.ref, {
            status: 'AVAILABLE',
            currentWashOrderId: '',
            currentTicketNumber: '',
            currentVehicleLabel: '',
            currentRegistration: '',
            currentWorkerNames: [],
            assignedAtMs: 0,
            startedAtMs: 0,
            estimatedDurationMinutes: 0,
            updatedAt: serverTimestamp(),
          });
        }
        const todayKey = getDayKey(nowMs);
        for (const ws of workerSnaps) {
          if (!ws.exists()) continue;
          const wd = ws.data();
          const nextCount = Math.max(0, Number(wd.currentAssignmentCount ?? 1) - 1);
          const sameDay = wd.lastCompletedDayKey === todayKey;
          const nextCompletedToday = Math.min(
            500,
            (sameDay ? Number(wd.completedTodayCount ?? 0) : 0) + 1,
          );
          tx.update(ws.ref, {
            currentAssignmentCount: nextCount,
            status: nextCount === 0 && wd.status === 'BUSY' ? 'AVAILABLE' : wd.status,
            completedTodayCount: nextCompletedToday,
            lastCompletedDayKey: todayKey,
            updatedAt: serverTimestamp(),
          });
        }
        if (assignmentId) {
          tx.update(doc(db, 'stations', params.stationId, 'assignments', assignmentId), {
            status: 'COMPLETED',
            releasedAtMs: nowMs,
            updatedAt: serverTimestamp(),
          });
        }
      }

      if (params.targetStatus === 'DELIVERED') {
        orderPatch.deliveredAtMs = nowMs;
      }

      if (params.targetStatus === 'CANCELLED' || params.targetStatus === 'QUEUED') {
        if (baySnap?.exists() && baySnap.data().currentWashOrderId === params.orderId) {
          tx.update(baySnap.ref, {
            status: 'AVAILABLE',
            currentWashOrderId: '',
            currentTicketNumber: '',
            currentVehicleLabel: '',
            currentRegistration: '',
            currentWorkerNames: [],
            assignedAtMs: 0,
            startedAtMs: 0,
            estimatedDurationMinutes: 0,
            updatedAt: serverTimestamp(),
          });
        }
        for (const ws of workerSnaps) {
          if (!ws.exists()) continue;
          const wd = ws.data();
          const nextCount = Math.max(0, Number(wd.currentAssignmentCount ?? 1) - 1);
          tx.update(ws.ref, {
            currentAssignmentCount: nextCount,
            status: nextCount === 0 && wd.status === 'BUSY' ? 'AVAILABLE' : wd.status,
            updatedAt: serverTimestamp(),
          });
        }
        if (assignmentId) {
          tx.update(doc(db, 'stations', params.stationId, 'assignments', assignmentId), {
            status: 'RELEASED',
            releasedAtMs: nowMs,
            reason: clampStr(params.note || 'Libération des ressources', 240),
            updatedAt: serverTimestamp(),
          });
        }
        if (params.targetStatus === 'QUEUED') {
          orderPatch.activeAssignmentId = '';
          orderPatch.activeBayId = '';
          orderPatch.activeBayName = '';
          orderPatch.activeWorkerIds = [];
          orderPatch.activeWorkerNames = [];
        }
      }

      tx.update(orderRef, orderPatch);

      tx.set(eventRef, {
        eventType: `STATUS_${params.targetStatus}`,
        previousStatus: order.status,
        newStatus: params.targetStatus,
        description: clampStr(
          params.note || `Passage de ${order.status} vers ${params.targetStatus}`,
          320,
        ),
        performedBy: params.userId,
        performedByName: clampStr(params.userName, 100),
        createdAt: serverTimestamp(),
      });
    });
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.UPDATE,
      `stations/${params.stationId}/washOrders/${params.orderId}`,
    );
  }
}
