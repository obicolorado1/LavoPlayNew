import { doc, runTransaction, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { db, handleFirestoreError, makeId, OperationType } from '../lib/firebase';
import { clampInt, clampStr, getDayKey } from '../lib/format';
import { BAY_STATUS_META, ORDER_STATUS_META } from './washWorkflowService';
import type {
  Bay,
  BayStatus,
  Employee,
  EmployeeStatus,
  ServiceCategory,
  ServiceItem,
  ServicePackage,
  VehicleCategory,
  VehicleSizeClass,
  WashOrder,
  WashOrderStatus,
} from '../types/domain';

export async function saveVehicleCategory(
  stationId: string,
  input: { id?: string; name: string; description?: string; sizeClass: VehicleSizeClass; sortOrder: number; isActive: boolean },
): Promise<string> {
  const id = input.id || makeId('vc');
  const ref = doc(db, 'stations', stationId, 'vehicleCategories', id);
  try {
    const base = {
      name: clampStr(input.name, 60),
      description: clampStr(input.description, 200),
      sizeClass: input.sizeClass,
      sortOrder: clampInt(input.sortOrder, 0, 1000),
      isActive: input.isActive,
      updatedAt: serverTimestamp(),
    };
    if (input.id) {
      await updateDoc(ref, base);
    } else {
      await setDoc(ref, { ...base, createdAt: serverTimestamp() });
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `stations/${stationId}/vehicleCategories/${id}`);
  }
}

export async function saveServiceCategory(
  stationId: string,
  input: { id?: string; name: string; description?: string; color: string; sortOrder: number; isActive: boolean },
): Promise<string> {
  const id = input.id || makeId('sc');
  const ref = doc(db, 'stations', stationId, 'serviceCategories', id);
  try {
    const base = {
      name: clampStr(input.name, 60),
      description: clampStr(input.description, 200),
      color: clampStr(input.color || '#38BDF8', 20),
      sortOrder: clampInt(input.sortOrder, 0, 1000),
      isActive: input.isActive,
      updatedAt: serverTimestamp(),
    };
    if (input.id) {
      await updateDoc(ref, base);
    } else {
      await setDoc(ref, { ...base, createdAt: serverTimestamp() });
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `stations/${stationId}/serviceCategories/${id}`);
  }
}

export async function saveServiceItem(
  stationId: string,
  input: Omit<ServiceItem, 'id'> & { id?: string },
): Promise<string> {
  const id = input.id || makeId('srv');
  const ref = doc(db, 'stations', stationId, 'services', id);
  const minTeam = clampInt(input.requiredTeamSizeMin, 1, 5);
  const maxTeam = clampInt(Math.max(minTeam, input.requiredTeamSizeMax), minTeam, 5);
  try {
    const base = {
      categoryId: input.categoryId,
      name: clampStr(input.name, 80),
      description: clampStr(input.description, 280),
      estimatedDurationMinutes: clampInt(input.estimatedDurationMinutes, 5, 480),
      requiredTeamSizeMin: minTeam,
      requiredTeamSizeMax: maxTeam,
      basePriceXof: clampInt(input.basePriceXof, 0, 5000000),
      pricesByCategory: input.pricesByCategory ?? {},
      compatibleVehicleCategoryIds: (input.compatibleVehicleCategoryIds ?? []).slice(0, 15),
      options: (input.options ?? []).slice(0, 10),
      isActive: input.isActive,
      updatedAt: serverTimestamp(),
    };
    if (input.id) {
      await updateDoc(ref, base);
    } else {
      await setDoc(ref, { ...base, createdAt: serverTimestamp() });
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `stations/${stationId}/services/${id}`);
  }
}

export async function saveServicePackage(
  stationId: string,
  input: Omit<ServicePackage, 'id'> & { id?: string },
): Promise<string> {
  const id = input.id || makeId('pkg');
  const ref = doc(db, 'stations', stationId, 'packages', id);
  try {
    const base = {
      name: clampStr(input.name, 80),
      description: clampStr(input.description, 280),
      priceXof: clampInt(input.priceXof, 0, 5000000),
      serviceIds: input.serviceIds.slice(0, 10),
      isActive: input.isActive,
      updatedAt: serverTimestamp(),
    };
    if (input.id) {
      await updateDoc(ref, base);
    } else {
      await setDoc(ref, { ...base, createdAt: serverTimestamp() });
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `stations/${stationId}/packages/${id}`);
  }
}

class BaySyncError extends Error {}

const EMPTY_BAY_OCCUPANCY = {
  currentWashOrderId: '',
  currentTicketNumber: '',
  currentVehicleLabel: '',
  currentRegistration: '',
  currentWorkerNames: [] as string[],
  assignedAtMs: 0,
  startedAtMs: 0,
  estimatedDurationMinutes: 0,
};

const ACTIVE_BAY_ORDER_STATUSES: WashOrderStatus[] = [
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
    'name' | 'code' | 'description' | 'vehicleSizeLimit' | 'isActive' | 'compatibleServiceCategoryIds' | 'compatibleVehicleCategoryIds' | 'equipmentLabel'
  > & { id?: string; status?: BayStatus },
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

export async function saveEmployee(
  stationId: string,
  input: Pick<
    Employee,
    'firstName' | 'lastName' | 'phone' | 'photoUrl' | 'skillServiceIds' | 'maxConcurrentAssignments' | 'isActive'
  > & { id?: string; status?: EmployeeStatus },
): Promise<string> {
  const id = input.id || makeId('emp');
  const ref = doc(db, 'stations', stationId, 'employees', id);
  const rawPhoto = clampStr(input.photoUrl, 500);
  const safePhoto =
    rawPhoto.startsWith('https://') || rawPhoto.startsWith('http://') || rawPhoto.startsWith('/')
      ? rawPhoto
      : '';
  try {
    if (input.id) {
      await updateDoc(ref, {
        firstName: clampStr(input.firstName, 60),
        lastName: clampStr(input.lastName, 60),
        phone: clampStr(input.phone, 40),
        photoUrl: safePhoto,
        skillServiceIds: input.skillServiceIds.slice(0, 25),
        maxConcurrentAssignments: clampInt(input.maxConcurrentAssignments, 1, 5),
        isActive: input.isActive,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        firstName: clampStr(input.firstName, 60),
        lastName: clampStr(input.lastName, 60),
        phone: clampStr(input.phone, 40),
        photoUrl: safePhoto,
        status: input.status ?? 'AVAILABLE',
        skillServiceIds: input.skillServiceIds.slice(0, 25),
        maxConcurrentAssignments: clampInt(input.maxConcurrentAssignments, 1, 5),
        currentAssignmentCount: 0,
        completedTodayCount: 0,
        lastCompletedDayKey: getDayKey(),
        isActive: input.isActive,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `stations/${stationId}/employees/${id}`);
  }
}

export async function updateEmployeeStatus(
  stationId: string,
  employeeId: string,
  status: EmployeeStatus,
): Promise<void> {
  try {
    await updateDoc(doc(db, 'stations', stationId, 'employees', employeeId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `stations/${stationId}/employees/${employeeId}`);
  }
}

// resolveServicePrice vit désormais dans pricingService.ts (pur, testable) ;
// ré-exporté ici pour les anciens imports.
export { resolveServicePrice } from './pricingService';

export type { ServiceCategory, VehicleCategory };
