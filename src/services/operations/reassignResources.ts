import { doc, runTransaction, serverTimestamp } from 'firebase/firestore';
import { db, handleFirestoreError, makeId, OperationType } from '../../lib/firebase';
import { clampStr } from '../../lib/format';
import { type Bay, type Employee, type WashOrder } from '../../types/domain';
import { isWorkerOnShift } from '../allocation/compatibility';
import { validateAssignmentCompatibility } from '../assignmentValidation';
import type { AssignResourcesInput } from './operationsShared';
import { readOrderVehicleCategories } from './operationsShared';

export async function reassignOrderResourcesAtomic(input: AssignResourcesInput): Promise<void> {
  const uniqueWorkers = [...new Set(input.workerIds)].slice(0, 5);
  if (uniqueWorkers.length === 0) {
    throw new Error('Sélectionnez au moins un laveur disponible.');
  }
  const orderRef = doc(db, 'stations', input.stationId, 'washOrders', input.orderId);
  const newBayRef = doc(db, 'stations', input.stationId, 'bays', input.bayId);
  const newAssignmentRef = doc(db, 'stations', input.stationId, 'assignments', makeId('asg'));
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
      const order = orderSnap.data() as WashOrder;
      if (order.status !== 'ASSIGNED' && order.status !== 'IN_PROGRESS') {
        throw new Error('Seule une commande affectée ou en cours peut être réaffectée.');
      }

      const oldBayId = order.activeBayId || '';
      const oldAssignmentId = order.activeAssignmentId || '';
      const oldWorkerIds = order.activeWorkerIds ?? [];

      const newBaySnap = await tx.get(newBayRef);
      if (!newBaySnap.exists()) throw new Error('Nouvelle baie introuvable.');
      const newBay = newBaySnap.data();
      if (oldBayId !== input.bayId && (!newBay.isActive || newBay.status !== 'AVAILABLE')) {
        throw new Error(`La baie "${newBay.name}" n’est pas disponible.`);
      }

      const oldBaySnap =
        oldBayId && oldBayId !== input.bayId
          ? await tx.get(doc(db, 'stations', input.stationId, 'bays', oldBayId))
          : null;

      const allWorkerIds = [...new Set([...oldWorkerIds, ...uniqueWorkers])];
      const workerSnaps = await Promise.all(
        allWorkerIds.map((wid) => tx.get(doc(db, 'stations', input.stationId, 'employees', wid))),
      );
      const snapMap = new Map(workerSnaps.map((s) => [s.id, s]));

      // Compute final assignment counts safely in memory before writing
      const workerNames: string[] = [];
      for (const wid of uniqueWorkers) {
        const ws = snapMap.get(wid);
        if (!ws || !ws.exists()) throw new Error('Laveur introuvable.');
        const wd = ws.data();
        const staying = oldWorkerIds.includes(wid);
        const cur = Number(wd.currentAssignmentCount ?? 0);
        const max = Number(wd.maxConcurrentAssignments ?? 1);
        if (!wd.isActive || ['BREAK', 'ABSENT', 'OFFLINE'].includes(wd.status)) {
          throw new Error(`${wd.firstName} n’est plus disponible.`);
        }
        if (!staying && !isWorkerOnShift(wd as Employee, Date.now())) {
          throw new Error(`${wd.firstName} n’est pas en poste sur ce créneau (quarts de travail).`);
        }
        if (!staying && cur >= max) {
          throw new Error(`${wd.firstName} a atteint sa capacité maximale.`);
        }
        workerNames.push(`${wd.firstName} ${wd.lastName}`.trim());
      }

      // Revérification transactionnelle (A1/Phase 5), avant toute écriture :
      // même baie = compatibilité seule (statut synthétique AVAILABLE) ;
      // nouvelle baie = elle est déjà vérifiée AVAILABLE ci-dessus.
      const vehicleCategories = await readOrderVehicleCategories(
        tx,
        input.stationId,
        order.vehicleCategoryId,
      );
      const finalWorkers = uniqueWorkers.map((wid) => {
        const snap = snapMap.get(wid)!;
        return { id: snap.id, ...snap.data() } as Employee;
      });
      const compatibility = validateAssignmentCompatibility({
        order,
        bay: { id: newBaySnap.id, ...newBay, status: 'AVAILABLE' } as Bay,
        workers: finalWorkers,
        vehicleCategories,
      });
      const overrideReason = clampStr(input.overrideReason, 240);
      const usesOverride =
        overrideReason.length >= 8 &&
        compatibility.overridableErrors.length > 0 &&
        compatibility.errors.length === compatibility.overridableErrors.length;
      if (!compatibility.ok && !usesOverride) {
        throw new Error(`Réaffectation refusée : ${compatibility.errors.join(' ')}`);
      }

      // Release old bay if changed
      if (oldBaySnap?.exists() && oldBaySnap.data().currentWashOrderId === input.orderId) {
        tx.update(oldBaySnap.ref, {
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

      // Occupy or refresh new bay
      const bayStatus = order.status === 'IN_PROGRESS' ? 'OCCUPIED' : 'RESERVED';
      tx.update(newBayRef, {
        status: bayStatus,
        currentWashOrderId: input.orderId,
        currentTicketNumber: order.ticketNumber,
        currentVehicleLabel: order.vehicleLabel,
        currentRegistration: order.registrationNumber || '',
        currentWorkerNames: workerNames,
        assignedAtMs: order.assignedAtMs || nowMs,
        startedAtMs: order.status === 'IN_PROGRESS' ? order.startedAtMs || nowMs : 0,
        estimatedDurationMinutes: Number(order.estimatedDurationMinutes ?? 30),
        updatedAt: serverTimestamp(),
      });

      // Update worker loads atomically
      for (const wid of allWorkerIds) {
        const ws = snapMap.get(wid);
        if (!ws || !ws.exists()) continue;
        const wd = ws.data();
        const wasIn = oldWorkerIds.includes(wid);
        const nowIn = uniqueWorkers.includes(wid);
        if (wasIn && !nowIn) {
          const next = Math.max(0, Number(wd.currentAssignmentCount ?? 1) - 1);
          tx.update(ws.ref, {
            currentAssignmentCount: next,
            status: next === 0 && wd.status === 'BUSY' ? 'AVAILABLE' : wd.status,
            updatedAt: serverTimestamp(),
          });
        } else if (!wasIn && nowIn) {
          const next = Number(wd.currentAssignmentCount ?? 0) + 1;
          tx.update(ws.ref, {
            currentAssignmentCount: next,
            status: 'BUSY',
            updatedAt: serverTimestamp(),
          });
        }
      }

      if (oldAssignmentId) {
        tx.update(doc(db, 'stations', input.stationId, 'assignments', oldAssignmentId), {
          status: 'REASSIGNED',
          releasedAtMs: nowMs,
          reason: clampStr(input.reason || 'Réaffectation contrôlée', 240),
          updatedAt: serverTimestamp(),
        });
      }

      tx.set(newAssignmentRef, {
        washOrderId: input.orderId,
        ticketNumber: order.ticketNumber,
        bayId: input.bayId,
        bayName: newBay.name,
        workerIds: uniqueWorkers,
        workerNames,
        allocationMode: input.allocationMode,
        status: 'ACTIVE',
        reason: clampStr(input.reason || 'Réaffectation', 240),
        ...(usesOverride ? { overrideReason } : {}),
        assignedBy: input.userId,
        assignedAtMs: nowMs,
        startedAtMs: order.status === 'IN_PROGRESS' ? order.startedAtMs || nowMs : 0,
        releasedAtMs: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      tx.update(orderRef, {
        activeAssignmentId: newAssignmentRef.id,
        activeBayId: input.bayId,
        activeBayName: newBay.name,
        activeWorkerIds: uniqueWorkers,
        activeWorkerNames: workerNames,
        updatedAt: serverTimestamp(),
      });

      tx.set(eventRef, {
        eventType: 'RESOURCES_REASSIGNED',
        previousStatus: order.status,
        newStatus: order.status,
        description: clampStr(
          `Réaffecté vers ${newBay.name} · Équipe : ${workerNames.join(', ')}${input.reason ? ` (${input.reason})` : ''}${usesOverride ? ` · Dérogation : ${overrideReason}` : ''}`,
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
