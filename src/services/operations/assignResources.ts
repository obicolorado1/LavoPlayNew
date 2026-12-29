import { doc, runTransaction, serverTimestamp } from 'firebase/firestore';
import { db, handleFirestoreError, makeId, OperationType } from '../../lib/firebase';
import { clampStr } from '../../lib/format';
import { type Bay, type Employee, type WashOrder } from '../../types/domain';
import { isWorkerOnShift } from '../allocation/compatibility';
import { validateAssignmentCompatibility } from '../assignmentValidation';
import type { AssignResourcesInput } from './operationsShared';
import { readOrderVehicleCategories } from './operationsShared';

/**
 * Atomic transaction guaranteeing zero double-booking of bay or workers.
 */
export async function assignOrderResourcesAtomic(input: AssignResourcesInput): Promise<void> {
  const uniqueWorkers = [...new Set(input.workerIds)].slice(0, 5);
  if (uniqueWorkers.length === 0) {
    throw new Error('Sélectionnez au moins un laveur disponible.');
  }

  const orderRef = doc(db, 'stations', input.stationId, 'washOrders', input.orderId);
  const bayRef = doc(db, 'stations', input.stationId, 'bays', input.bayId);
  const assignmentRef = doc(db, 'stations', input.stationId, 'assignments', makeId('asg'));
  const eventRef = doc(
    db,
    'stations',
    input.stationId,
    'washOrders',
    input.orderId,
    'events',
    makeId('evt'),
  );
  const nowMs = Date.now();

  try {
    await runTransaction(db, async (tx) => {
      const orderSnap = await tx.get(orderRef);
      if (!orderSnap.exists()) throw new Error('Commande introuvable.');
      const order = orderSnap.data();
      if (order.status !== 'QUEUED') {
        throw new Error('Ce véhicule n’est plus en attente dans la file.');
      }

      const baySnap = await tx.get(bayRef);
      if (!baySnap.exists()) throw new Error('Baie introuvable.');
      const bay = baySnap.data();
      if (!bay.isActive || bay.status !== 'AVAILABLE') {
        throw new Error(`La baie "${bay.name}" vient d’être occupée ou désactivée.`);
      }

      const workerSnaps = await Promise.all(
        uniqueWorkers.map((wid) => tx.get(doc(db, 'stations', input.stationId, 'employees', wid))),
      );

      const workerNames: string[] = [];
      const workerUpdates: { id: string; nextCount: number }[] = [];

      for (let i = 0; i < workerSnaps.length; i++) {
        const ws = workerSnaps[i];
        if (!ws || !ws.exists()) throw new Error('Laveur introuvable.');
        const wd = ws.data();
        if (!wd.isActive || ['BREAK', 'ABSENT', 'OFFLINE'].includes(wd.status)) {
          throw new Error(`${wd.firstName} n’est plus disponible.`);
        }
        if (!isWorkerOnShift(wd as Employee, Date.now())) {
          throw new Error(`${wd.firstName} n’est pas en poste sur ce créneau (quarts de travail).`);
        }
        const cur = Number(wd.currentAssignmentCount ?? 0);
        const max = Number(wd.maxConcurrentAssignments ?? 1);
        if (cur >= max) {
          throw new Error(`${wd.firstName} a atteint sa capacité maximale.`);
        }
        workerNames.push(`${wd.firstName} ${wd.lastName}`.trim());
        workerUpdates.push({ id: ws.id, nextCount: cur + 1 });
      }

      // Revérification transactionnelle (A1/Phase 5) : compatibilité de la
      // baie, couverture des compétences et taille d'équipe, relues dans
      // cette transaction — jamais seulement depuis l'état de l'UI (§8.6).
      const vehicleCategories = await readOrderVehicleCategories(
        tx,
        input.stationId,
        order.vehicleCategoryId,
      );
      const compatibility = validateAssignmentCompatibility({
        order: { id: orderSnap.id, ...order } as WashOrder,
        bay: { id: baySnap.id, ...bay } as Bay,
        workers: workerSnaps.map((s) => ({ id: s.id, ...s.data() })) as Employee[],
        vehicleCategories,
      });
      const overrideReason = clampStr(input.overrideReason, 240);
      const usesOverride =
        overrideReason.length >= 8 &&
        compatibility.overridableErrors.length > 0 &&
        compatibility.errors.length === compatibility.overridableErrors.length;
      if (!compatibility.ok && !usesOverride) {
        throw new Error(`Affectation refusée : ${compatibility.errors.join(' ')}`);
      }

      tx.update(bayRef, {
        status: 'RESERVED',
        currentWashOrderId: input.orderId,
        currentTicketNumber: order.ticketNumber,
        currentVehicleLabel: order.vehicleLabel,
        currentRegistration: order.registrationNumber || '',
        currentWorkerNames: workerNames,
        assignedAtMs: nowMs,
        startedAtMs: 0,
        estimatedDurationMinutes: Number(order.estimatedDurationMinutes ?? 30),
        updatedAt: serverTimestamp(),
      });

      for (const wu of workerUpdates) {
        tx.update(doc(db, 'stations', input.stationId, 'employees', wu.id), {
          status: 'BUSY',
          currentAssignmentCount: wu.nextCount,
          updatedAt: serverTimestamp(),
        });
      }

      tx.set(assignmentRef, {
        washOrderId: input.orderId,
        ticketNumber: order.ticketNumber,
        bayId: input.bayId,
        bayName: bay.name,
        workerIds: uniqueWorkers,
        workerNames,
        allocationMode: input.allocationMode,
        status: 'ACTIVE',
        reason: clampStr(input.reason, 240),
        ...(usesOverride ? { overrideReason } : {}),
        assignedBy: input.userId,
        assignedAtMs: nowMs,
        startedAtMs: 0,
        releasedAtMs: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      tx.update(orderRef, {
        status: 'ASSIGNED',
        activeAssignmentId: assignmentRef.id,
        activeBayId: input.bayId,
        activeBayName: bay.name,
        activeWorkerIds: uniqueWorkers,
        activeWorkerNames: workerNames,
        assignedAtMs: nowMs,
        updatedAt: serverTimestamp(),
      });

      tx.set(eventRef, {
        eventType: 'RESOURCES_ASSIGNED',
        previousStatus: 'QUEUED',
        newStatus: 'ASSIGNED',
        description: clampStr(
          `Affecté à ${bay.name} · Équipe : ${workerNames.join(', ')} (${input.allocationMode})${usesOverride ? ` · Dérogation : ${overrideReason}` : ''}`,
          320,
        ),
        performedBy: input.userId,
        performedByName: clampStr(input.userName, 100),
        createdAt: serverTimestamp(),
      });
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `stations/${input.stationId}/assignments`);
  }
}
