import { doc, runTransaction, serverTimestamp, setDoc } from 'firebase/firestore';
import { db, handleFirestoreError, makeId, OperationType } from '../../lib/firebase';
import { clampStr } from '../../lib/format';
import { ORDER_STATUS_META } from '../washWorkflowService';
import { type Bay, type BayStatus, type WashOrder, type WashOrderStatus } from '../../types/domain';

/**
 * Constantes de synchronisation baie ↔ commande partagées par
 * `catalogBays` (saveBay) et `catalogBayStatus` (updateBayStatus).
 */
export class BaySyncError extends Error {}

export const EMPTY_BAY_OCCUPANCY = {
  currentWashOrderId: '',
  currentTicketNumber: '',
  currentVehicleLabel: '',
  currentRegistration: '',
  currentWorkerNames: [] as string[],
  assignedAtMs: 0,
  startedAtMs: 0,
  estimatedDurationMinutes: 0,
};

export const ACTIVE_BAY_ORDER_STATUSES: WashOrderStatus[] = [
  'ASSIGNED',
  'IN_PROGRESS',
  'QUALITY_CHECK',
];

export interface UpdateBayStatusOptions {
  /**
   * Optional atomic release for urgent bay liberation (e.g. breakdown/maintenance).
   * When provided, an active ASSIGNED or IN_PROGRESS linked order is returned to QUEUED,
   * its assignment is marked RELEASED, and its workers' currentAssignmentCount is decremented.
   * When omitted, changing the status of a bay linked to an active order is rejected.
   */
  releaseLinkedOrder?: {
    userId: string;
    userName: string;
    reason?: string;
  };
}

export interface UpdateBayStatusResult {
  releasedOrderTicket?: string;
  releasedWorkerCount: number;
}

export async function saveBay(
  stationId: string,
  input: Pick<
    Bay,
    'name' | 'code' | 'description' | 'vehicleSizeLimit' | 'isActive' | 'compatibleServiceCategoryIds' | 'compatibleVehicleCategoryIds' | 'equipmentLabel' | 'equipmentIds'
  > & { id?: string | undefined; status?: BayStatus | undefined },
): Promise<string> {
  const id = input.id || makeId('bay');
  const ref = doc(db, 'stations', stationId, 'bays', id);
  try {
    if (input.id) {
      await runTransaction(db, async (tx) => {
        const baySnap = await tx.get(ref);
        if (!baySnap.exists()) throw new BaySyncError('Baie introuvable.');
        const bay = baySnap.data() as Bay;
        const patch: Record<string, unknown> = {
          name: clampStr(input.name, 60),
          code: clampStr(input.code, 20),
          description: clampStr(input.description, 240),
          vehicleSizeLimit: input.vehicleSizeLimit,
          isActive: input.isActive,
          compatibleServiceCategoryIds: input.compatibleServiceCategoryIds.slice(0, 15),
          compatibleVehicleCategoryIds: input.compatibleVehicleCategoryIds.slice(0, 15),
          equipmentLabel: clampStr(input.equipmentLabel, 160),
          equipmentIds: (input.equipmentIds ?? []).slice(0, 10),
          updatedAt: serverTimestamp(),
        };

        if (!input.isActive && bay.currentWashOrderId) {
          const orderSnap = await tx.get(
            doc(db, 'stations', stationId, 'washOrders', bay.currentWashOrderId),
          );
          if (orderSnap.exists()) {
            const order = orderSnap.data() as WashOrder;
            if (
              ACTIVE_BAY_ORDER_STATUSES.includes(order.status) &&
              (order.activeBayId || '') === id
            ) {
              throw new BaySyncError(
                `Impossible de désactiver la baie : le dossier ${order.ticketNumber} (${ORDER_STATUS_META[order.status].label}) y est toujours affecté.`,
              );
            }
          }
          Object.assign(patch, EMPTY_BAY_OCCUPANCY);
        }

        tx.update(ref, patch);
      });
    } else {
      await setDoc(ref, {
        name: clampStr(input.name, 60),
        code: clampStr(input.code, 20),
        description: clampStr(input.description, 240),
        vehicleSizeLimit: input.vehicleSizeLimit,
        status: input.status ?? 'AVAILABLE',
        isActive: input.isActive,
        compatibleServiceCategoryIds: input.compatibleServiceCategoryIds.slice(0, 15),
        compatibleVehicleCategoryIds: input.compatibleVehicleCategoryIds.slice(0, 15),
        equipmentLabel: clampStr(input.equipmentLabel, 160),
        equipmentIds: (input.equipmentIds ?? []).slice(0, 10),
        ...EMPTY_BAY_OCCUPANCY,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return id;
  } catch (error) {
    if (error instanceof BaySyncError) throw error;
    handleFirestoreError(error, OperationType.WRITE, `stations/${stationId}/bays/${id}`);
  }
}
