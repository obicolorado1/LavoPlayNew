import type { User } from 'firebase/auth';
import type { Dispatch, SetStateAction } from 'react';
import { offlineDb } from '../lib/offlineDb';
import { createWashOrderAtomic } from '../services/operationsRepository';

/** Paramètres de la synchronisation des brouillons hors ligne (Phase 8). */
export interface SyncPendingDraftsParams {
  activeStationId: string | null;
  user: User | null;
  actorDisplayName: string;
  syncingDrafts: boolean;
  setSyncingDrafts: Dispatch<SetStateAction<boolean>>;
  refreshPendingDrafts: () => Promise<void>;
}

/**
 * Joue les brouillons Dexie en attente via la transaction de création
 * idempotente (une commande par clé) ; échecs marqués FAILED.
 * Extrait du callback du provider (Phase 8).
 */
export async function syncPendingDraftsNow(
  p: SyncPendingDraftsParams,
): Promise<{ synced: number; failed: number }> {
  const { activeStationId, user, actorDisplayName, syncingDrafts, setSyncingDrafts, refreshPendingDrafts } =
    p;
  if (!activeStationId || !user || syncingDrafts) return { synced: 0, failed: 0 };
  setSyncingDrafts(true);
  let synced = 0;
  let failed = 0;
  try {
    const drafts = await offlineDb.pendingDrafts
      .where('stationId')
      .equals(activeStationId)
      .toArray();
    for (const draft of drafts) {
      try {
        await offlineDb.pendingDrafts.update(draft.idempotencyKey, {
          syncStatus: 'SYNCING',
          attempts: draft.attempts + 1,
        });
        await createWashOrderAtomic({
          stationId: activeStationId,
          userId: user.uid,
          userName: draft.createdByName || actorDisplayName,
          customerId: draft.customerId,
          customerName: draft.customerName,
          customerPhone: draft.customerPhone,
          vehicleCategoryId: draft.vehicleCategoryId,
          vehicleCategoryName: draft.vehicleCategoryName,
          vehicleLabel: draft.vehicleLabel,
          registrationNumber: draft.registrationNumber,
          priority: draft.priority,
          priorityReason: draft.priorityReason,
          servicesSnapshot: draft.servicesSnapshot,
          subtotalXof: draft.subtotalXof,
          discountXof: draft.discountXof,
          totalXof: draft.totalXof,
          estimatedDurationMinutes: draft.estimatedDurationMinutes,
          notes: draft.notes,
          clientIdempotencyKey: draft.idempotencyKey,
        });
        await offlineDb.pendingDrafts.delete(draft.idempotencyKey);
        synced++;
      } catch (err) {
        failed++;
        await offlineDb.pendingDrafts.update(draft.idempotencyKey, {
          syncStatus: 'FAILED',
          lastError: err instanceof Error ? err.message : 'Erreur de synchronisation',
        });
      }
    }
    await refreshPendingDrafts();
  } finally {
    setSyncingDrafts(false);
  }
  return { synced, failed };
}
