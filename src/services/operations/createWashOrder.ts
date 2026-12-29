import { doc, increment, runTransaction, serverTimestamp, updateDoc } from 'firebase/firestore';
import { db, handleFirestoreError, makeId, OperationType } from '../../lib/firebase';
import { clampInt, clampStr, formatTicketNumber } from '../../lib/format';
import { getPeriodKey, getStationLockMessage, isStationSuspended, SAAS_PLANS } from '../../lib/saasPlans';
import { type OrderServiceSnapshot, type PlanId, type PriorityLevel, type Station } from '../../types/domain';

export interface CreateWashOrderInput {
  stationId: string;
  userId: string;
  userName: string;
  customerId?: string | undefined;
  customerName: string;
  customerPhone: string;
  vehicleCategoryId: string;
  vehicleCategoryName: string;
  vehicleId?: string | undefined;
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
    const result = await runTransaction(db, async (tx) => {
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

      if (input.vehicleId) {
        const vehSnap = await tx.get(doc(db, 'stations', input.stationId, 'vehicles', input.vehicleId));
        if (!vehSnap.exists()) throw new Error('Véhicule sélectionné introuvable.');
      }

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
        vehicleId: clampStr(input.vehicleId, 128),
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

    // A6 finitions : compteur de visites du véhicule lié, en
    // best-effort hors transaction. Les règles limitent les champs
    // modifiables sur `vehicles` (visitCount déployé séparément) :
    // un échec ici ne doit jamais faire échouer une commande déjà
    // confirmée — on perd seulement l'incrément.
    if (input.vehicleId && !result.deduplicated) {
      try {
        await updateDoc(doc(db, 'stations', input.stationId, 'vehicles', input.vehicleId), {
          visitCount: increment(1),
          updatedAt: serverTimestamp(),
        });
      } catch {
        // Ignoré volontairement (règles non encore déployées, etc.).
      }
    }
    return result;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `stations/${input.stationId}/washOrders`);
  }
}
