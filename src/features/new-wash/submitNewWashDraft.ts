import { offlineDb } from '../../lib/offlineDb';
import { createWashOrderAtomic } from '../../services/operationsRepository';
import type { OrderServiceSnapshot, PriorityLevel } from '../../types/domain';

/** Données résolues (trimées) d'une commande saisie dans le wizard. */
export interface SubmitWashOrderInput {
  isOnline: boolean;
  idempotencyKey: string;
  stationId: string;
  userId: string;
  userName: string;
  customerId?: string | undefined;
  customerName: string;
  customerPhone: string;
  vehicleCategoryId: string;
  vehicleCategoryName: string;
  vehicleLabel: string;
  vehicleId?: string | undefined;
  registrationNumber: string;
  priority: PriorityLevel;
  priorityReason: string;
  servicesSnapshot: OrderServiceSnapshot[];
  subtotalXof: number;
  discountXof: number;
  totalXof: number;
  estimatedDurationMinutes: number;
  notes: string;
  refreshPendingDrafts: () => Promise<void>;
}

export type SubmitWashOrderResult =
  | { kind: 'offline-draft' }
  | { kind: 'created'; ticketNumber: string; queueSequence: number; deduplicated?: boolean };

/**
 * Soumet une commande du wizard (Phase 8, extrait de `handleSubmit`) :
 * hors ligne → brouillon Dexie idempotent en attente de synchronisation ;
 * en ligne → transaction Firestore (ticket séquentiel + déduplication).
 */
export async function submitWashOrder(
  input: SubmitWashOrderInput,
): Promise<SubmitWashOrderResult> {
  if (!input.isOnline) {
    await offlineDb.pendingDrafts.put({
      idempotencyKey: input.idempotencyKey,
      stationId: input.stationId,
      customerId: input.customerId,
      customerName: input.customerName,
      customerPhone: input.customerPhone,
      vehicleCategoryId: input.vehicleCategoryId,
      vehicleCategoryName: input.vehicleCategoryName,
      vehicleLabel: input.vehicleLabel,
      vehicleId: input.vehicleId,
      registrationNumber: input.registrationNumber,
      priority: input.priority,
      priorityReason: input.priorityReason,
      servicesSnapshot: input.servicesSnapshot,
      subtotalXof: input.subtotalXof,
      discountXof: input.discountXof,
      totalXof: input.totalXof,
      estimatedDurationMinutes: input.estimatedDurationMinutes,
      notes: input.notes,
      createdByName: input.userName,
      createdAtMs: Date.now(),
      syncStatus: 'PENDING',
      attempts: 0,
    });
    await input.refreshPendingDrafts();
    return { kind: 'offline-draft' };
  }

  const res = await createWashOrderAtomic({
    stationId: input.stationId,
    userId: input.userId,
    userName: input.userName,
    customerId: input.customerId,
    customerName: input.customerName,
    customerPhone: input.customerPhone,
    vehicleCategoryId: input.vehicleCategoryId,
    vehicleCategoryName: input.vehicleCategoryName,
    vehicleLabel: input.vehicleLabel,
    vehicleId: input.vehicleId,
    registrationNumber: input.registrationNumber,
    priority: input.priority,
    priorityReason: input.priorityReason,
    servicesSnapshot: input.servicesSnapshot,
    subtotalXof: input.subtotalXof,
    discountXof: input.discountXof,
    totalXof: input.totalXof,
    estimatedDurationMinutes: input.estimatedDurationMinutes,
    notes: input.notes,
    clientIdempotencyKey: input.idempotencyKey,
  });
  return {
    kind: 'created',
    ticketNumber: res.ticketNumber,
    queueSequence: res.queueSequence,
    deduplicated: res.deduplicated ?? false,
  };
}
