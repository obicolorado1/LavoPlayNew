import { doc, runTransaction, serverTimestamp } from 'firebase/firestore';
import { db, handleFirestoreError, makeId, OperationType } from '../../lib/firebase';
import { clampStr } from '../../lib/format';
import { BAY_STATUS_META, ORDER_STATUS_META } from '../washWorkflowService';
import { type Bay, type BayStatus, type Employee, type WashOrder } from '../../types/domain';
import { ACTIVE_BAY_ORDER_STATUSES, BaySyncError, EMPTY_BAY_OCCUPANCY } from './catalogBays';
import type { UpdateBayStatusOptions, UpdateBayStatusResult } from './catalogBays';

export async function updateBayStatus(
  stationId: string,
  bayId: string,
  status: BayStatus,
  options?: UpdateBayStatusOptions,
): Promise<UpdateBayStatusResult> {
  if (status === 'OCCUPIED' || status === 'RESERVED') {
    throw new Error(
      'Utilisez l’affectation d’un véhicule pour passer une baie en Réservée ou Occupée.',
    );
  }

  const bayRef = doc(db, 'stations', stationId, 'bays', bayId);
  const nowMs = Date.now();

  try {
    return await runTransaction(db, async (tx) => {
      const baySnap = await tx.get(bayRef);
      if (!baySnap.exists()) throw new BaySyncError('Baie introuvable.');
      const bay = baySnap.data() as Bay;
      const currentOrderId = bay.currentWashOrderId || '';

      if (currentOrderId) {
        const orderRef = doc(db, 'stations', stationId, 'washOrders', currentOrderId);
        const orderSnap = await tx.get(orderRef);

        if (orderSnap.exists()) {
          const order = orderSnap.data() as WashOrder;
          const isActivelyLinked =
            ACTIVE_BAY_ORDER_STATUSES.includes(order.status) &&
            (order.activeBayId || '') === bayId;

          if (isActivelyLinked) {
            if (!options?.releaseLinkedOrder) {
              throw new BaySyncError(
                `Impossible de passer la baie en « ${BAY_STATUS_META[status].label} » : le dossier ${order.ticketNumber} est toujours ${ORDER_STATUS_META[order.status].label.toLowerCase()}. Terminez, réaffectez ou libérez d’abord ce lavage.`,
              );
            }
            if (order.status === 'QUALITY_CHECK') {
              throw new BaySyncError(
                `Le dossier ${order.ticketNumber} est en contrôle qualité. Validez ou reprenez le contrôle avant de libérer la baie.`,
              );
            }

            // Read all related documents before issuing any write in the transaction
            const uniqueWorkerIds = [...new Set(order.activeWorkerIds ?? [])];
            const workerSnaps = await Promise.all(
              uniqueWorkerIds.map((wid) =>
                tx.get(doc(db, 'stations', stationId, 'employees', wid)),
              ),
            );
            const assignmentId = order.activeAssignmentId || '';
            const assignmentSnap = assignmentId
              ? await tx.get(doc(db, 'stations', stationId, 'assignments', assignmentId))
              : null;

            const releaseReason = clampStr(
              options.releaseLinkedOrder.reason?.trim() ||
                `Baie passée en ${BAY_STATUS_META[status].label} — véhicule remis en file d’attente`,
              240,
            );

            tx.update(bayRef, {
              status,
              ...EMPTY_BAY_OCCUPANCY,
              updatedAt: serverTimestamp(),
            });

            let releasedWorkerCount = 0;
            for (const ws of workerSnaps) {
              if (!ws.exists()) continue;
              releasedWorkerCount += 1;
              const wd = ws.data() as Employee;
              const nextCount = Math.max(0, Number(wd.currentAssignmentCount ?? 1) - 1);
              tx.update(ws.ref, {
                currentAssignmentCount: nextCount,
                status: nextCount === 0 && wd.status === 'BUSY' ? 'AVAILABLE' : wd.status,
                updatedAt: serverTimestamp(),
              });
            }

            if (assignmentSnap?.exists()) {
              tx.update(assignmentSnap.ref, {
                status: 'RELEASED',
                releasedAtMs: nowMs,
                reason: releaseReason,
                updatedAt: serverTimestamp(),
              });
            }

            tx.update(orderRef, {
              status: 'QUEUED',
              activeAssignmentId: '',
              activeBayId: '',
              activeBayName: '',
              activeWorkerIds: [],
              activeWorkerNames: [],
              assignedAtMs: 0,
              startedAtMs: 0,
              updatedAt: serverTimestamp(),
            });

            tx.set(
              doc(
                db,
                'stations',
                stationId,
                'washOrders',
                currentOrderId,
                'events',
                makeId('evt'),
              ),
              {
                eventType: 'BAY_RELEASED_TO_QUEUE',
                previousStatus: order.status,
                newStatus: 'QUEUED',
                description: clampStr(
                  `Baie ${bay.name} → ${BAY_STATUS_META[status].label} : ${releaseReason}`,
                  320,
                ),
                performedBy: options.releaseLinkedOrder.userId,
                performedByName: clampStr(options.releaseLinkedOrder.userName, 100),
                createdAt: serverTimestamp(),
              },
            );

            return {
              releasedOrderTicket: order.ticketNumber,
              releasedWorkerCount,
            };
          }
        }
      }

      // Unlinked or orphaned bay reference: safe to clear and update status
      tx.update(bayRef, {
        status,
        ...EMPTY_BAY_OCCUPANCY,
        updatedAt: serverTimestamp(),
      });
      return { releasedWorkerCount: 0 };
    });
  } catch (error) {
    if (error instanceof BaySyncError) throw error;
    handleFirestoreError(error, OperationType.UPDATE, `stations/${stationId}/bays/${bayId}`);
  }
}
