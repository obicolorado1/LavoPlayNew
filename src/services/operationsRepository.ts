import {
  doc,
  increment,
  runTransaction,
  serverTimestamp,
  updateDoc,
  type Transaction,
} from 'firebase/firestore';
import { db, handleFirestoreError, makeId, OperationType } from '../lib/firebase';
import { clampInt, clampStr, formatTicketNumber, getDayKey } from '../lib/format';
import {
  getPeriodKey,
  getStationLockMessage,
  isStationSuspended,
  SAAS_PLANS,
} from '../lib/saasPlans';
import type {
  AllocationMode,
  Bay,
  Employee,
  OrderServiceSnapshot,
  PlanId,
  PriorityLevel,
  Station,
  VehicleCategory,
  WashOrder,
  WashOrderStatus,
} from '../types/domain';
import { validateAssignmentCompatibility } from './assignmentValidation';
import { describeQueueSwap } from './queueService';
import { canTransition } from './washWorkflowService';

/**
 * Lit (dans la transaction en cours) la catégorie du véhicule de la
 * commande, pour revérifier la compatibilité de la baie côté données
 * (anomalie A1 / Phase 5). Tableau vide si la catégorie est absente :
 * le validateur ignore alors le contrôle de gabarit, comme l'analyse.
 */
async function readOrderVehicleCategories(
  tx: Transaction,
  stationId: string,
  vehicleCategoryId: string | undefined,
): Promise<VehicleCategory[]> {
  if (!vehicleCategoryId) return [];
  const snap = await tx.get(
    doc(db, 'stations', stationId, 'vehicleCategories', vehicleCategoryId),
  );
  return snap.exists()
    ? [{ id: snap.id, ...(snap.data() as Omit<VehicleCategory, 'id'>) }]
    : [];
}

export interface CreateWashOrderInput {
  stationId: string;
  userId: string;
  userName: string;
  customerId?: string;
  customerName: string;
  customerPhone: string;
  vehicleCategoryId: string;
  vehicleCategoryName: string;
  vehicleLabel: string;
  registrationNumber: string;
  priority: PriorityLevel;
  priorityReason: string;
  servicesSnapshot: OrderServiceSnapshot[];
  subtotalXof: number;
  discountXof: number;
  totalXof: number;
  estimatedDurationMinutes: number;
  notes: string;
  clientIdempotencyKey?: string;
}

export async function createWashOrderAtomic(
  input: CreateWashOrderInput,
): Promise<{ id: string; ticketNumber: string; queueSequence: number; deduplicated?: boolean }> {
  const stationRef = doc(db, 'stations', input.stationId);
  const rawKey = clampStr(input.clientIdempotencyKey, 100);
  const safeKey = rawKey && /^[a-zA-Z0-9_-]{1,100}$/.test(rawKey) ? rawKey : '';
  const orderId = safeKey ? `ord_${safeKey}` : makeId('ord');
  const orderRef = doc(db, 'stations', input.stationId, 'washOrders', orderId);
  const eventRef = doc(db, 'stations', input.stationId, 'washOrders', orderId, 'events', makeId('evt'));
  const nowMs = Date.now();

  try {
    return await runTransaction(db, async (tx) => {
      if (safeKey) {
        const existingSnap = await tx.get(orderRef);
        if (existingSnap.exists()) {
          const existing = existingSnap.data();
          return {
            id: existingSnap.id,
            ticketNumber: String(existing.ticketNumber ?? ''),
            queueSequence: Number(existing.queueSequence ?? 0),
            deduplicated: true,
          };
        }
      }

      const stationSnap = await tx.get(stationRef);
      if (!stationSnap.exists()) {
        throw new Error('Station introuvable.');
      }
      const sData = stationSnap.data() as Station;
      if (isStationSuspended(sData, nowMs)) {
        throw new Error(getStationLockMessage(sData, nowMs));
      }
      const periodKey = getPeriodKey(nowMs);
      const currentCount =
        sData.currentPeriodKey === periodKey ? Number(sData.monthlyOrderCount ?? 0) : 0;
      const planId = (sData.planId as PlanId) || 'FREE_TRIAL';
      const maxOrders = Number(
        sData.maxOrdersPerMonth ?? (SAAS_PLANS[planId]?.maxOrdersPerMonth ?? 250),
      );
      if (currentCount >= maxOrders) {
        throw new Error(
          `Quota mensuel atteint (${maxOrders} tickets). Passez au forfait supérieur dans Abonnement.`,
        );
      }

      // Compatibilité prestation ↔ catégorie revérifiée côté données (§4.4) :
      // relecture des prestations du catalogue dans la transaction, avant
      // toute écriture. Liste vide = compatible toutes catégories.
      const uniqueServiceIds = [...new Set(input.servicesSnapshot.map((s) => s.serviceId))];
      const serviceSnaps = await Promise.all(
        uniqueServiceIds.map((sid) =>
          tx.get(doc(db, 'stations', input.stationId, 'services', sid)),
        ),
      );
      for (const sSnap of serviceSnaps) {
        if (!sSnap.exists()) continue;
        const compat = (sSnap.data().compatibleVehicleCategoryIds ?? []) as string[];
        if (compat.length > 0 && !compat.includes(input.vehicleCategoryId)) {
          const snap = input.servicesSnapshot.find((s) => s.serviceId === sSnap.id);
          throw new Error(
            `Prestation « ${snap?.serviceName ?? sSnap.id} » incompatible avec la catégorie ${input.vehicleCategoryName}.`,
          );
        }
      }

      const ticketSeq = Number(sData.nextTicketSequence ?? 1);
      const queueSeq = Number(sData.nextQueueSequence ?? 1);
      const ticketNumber = formatTicketNumber(ticketSeq);

      let customerId = input.customerId || '';
      if (!customerId && input.customerName.trim().length >= 2) {
        const custRef = doc(db, 'stations', input.stationId, 'customers', makeId('cli'));
        customerId = custRef.id;
        tx.set(custRef, {
          firstName: clampStr(input.customerName, 60),
          lastName: '',
          phone: clampStr(input.customerPhone, 40),
          email: '',
          notes: '',
          visitCount: 1,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else if (customerId) {
        tx.update(doc(db, 'stations', input.stationId, 'customers', customerId), {
          visitCount: increment(1),
          updatedAt: serverTimestamp(),
        });
      }

      tx.update(stationRef, {
        nextTicketSequence: ticketSeq + 1,
        nextQueueSequence: queueSeq + 1,
        monthlyOrderCount: currentCount + 1,
        currentPeriodKey: periodKey,
        updatedAt: serverTimestamp(),
      });

      const safeSubtotal = clampInt(input.subtotalXof, 0, 10000000);
      const safeDiscount = clampInt(input.discountXof, 0, safeSubtotal);
      const safeTotal = Math.max(0, safeSubtotal - safeDiscount);

      tx.set(orderRef, {
        ticketNumber,
        status: 'QUEUED',
        paymentStatus: 'UNPAID',
        queueSequence: queueSeq,
        priority: input.priority,
        priorityReason: clampStr(input.priorityReason, 240),
        customerId,
        customerName: clampStr(input.customerName || 'Client de passage', 120),
        customerPhone: clampStr(input.customerPhone, 40),
        vehicleId: '',
        vehicleCategoryId: input.vehicleCategoryId,
        vehicleCategoryName: clampStr(input.vehicleCategoryName, 60),
        vehicleLabel: clampStr(input.vehicleLabel, 120),
        registrationNumber: clampStr(input.registrationNumber.toUpperCase(), 30),
        servicesSnapshot: input.servicesSnapshot.slice(0, 15),
        subtotalXof: safeSubtotal,
        discountXof: safeDiscount,
        totalXof: safeTotal,
        amountPaidXof: 0,
        estimatedDurationMinutes: clampInt(input.estimatedDurationMinutes, 1, 720),
        actualDurationMinutes: 0,
        activeAssignmentId: '',
        activeBayId: '',
        activeBayName: '',
        activeWorkerIds: [],
        activeWorkerNames: [],
        qualityNote: '',
        arrivalAtMs: nowMs,
        assignedAtMs: 0,
        startedAtMs: 0,
        qualityCheckAtMs: 0,
        completedAtMs: 0,
        deliveredAtMs: 0,
        notes: clampStr(input.notes, 400),
        clientIdempotencyKey: clampStr(input.clientIdempotencyKey, 100),
        createdBy: input.userId,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      tx.set(eventRef, {
        eventType: 'ORDER_CREATED',
        previousStatus: '',
        newStatus: 'QUEUED',
        description: `Entrée en file #${queueSeq} (${ticketNumber}) — ${input.vehicleLabel}`,
        performedBy: input.userId,
        performedByName: clampStr(input.userName, 100),
        createdAt: serverTimestamp(),
      });

      return { id: orderId, ticketNumber, queueSequence: queueSeq };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `stations/${input.stationId}/washOrders`);
  }
}

export interface AssignResourcesInput {
  stationId: string;
  orderId: string;
  bayId: string;
  workerIds: string[];
  allocationMode: AllocationMode;
  reason?: string;
  /** Dérogation §8.5 : motif obligatoire (≥ 8 car.) pour forcer une incompatibilité dérogable. */
  overrideReason?: string;
  userId: string;
  userName: string;
}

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
        if (!ws.exists()) throw new Error('Laveur introuvable.');
        const wd = ws.data();
        if (!wd.isActive || ['BREAK', 'ABSENT', 'OFFLINE'].includes(wd.status)) {
          throw new Error(`${wd.firstName} n’est plus disponible.`);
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

export async function transitionWashOrderAtomic(params: {
  stationId: string;
  orderId: string;
  targetStatus: WashOrderStatus;
  userId: string;
  userName: string;
  note?: string;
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
