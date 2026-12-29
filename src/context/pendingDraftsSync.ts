import type { User } from 'firebase/auth';
import type { Dispatch, SetStateAction } from 'react';
import { logSyncJournal, offlineDb } from '../lib/offlineDb';
import { backoffDelayMs, selectDraftsToSync } from '../lib/pendingDraftsSyncPolicy';
import { createVehicleIfAbsent } from '../services/crmRepository';
import { createWashOrderAtomic } from '../services/operationsRepository';

/** Paramètres de la synchronisation des brouillons hors ligne (Phase 8/9). */
export interface SyncPendingDraftsParams {
  activeStationId: string | null;
  user: User | null;
  actorDisplayName: string;
  syncingDrafts: boolean;
  setSyncingDrafts: Dispatch<SetStateAction<boolean>>;
  refreshPendingDrafts: () => Promise<void>;
  /**
   * false = rejeu automatique (reconnexion) : sélection politique
   * (plafond de tentatives + backoff). true = rejeu manuel explicite :
   * tous les brouillons de la station sont rejoués, échecs inclus.
   */
  includeFailed: boolean;
}

/**
 * Joue les brouillons Dexie éligibles via la transaction de création
 * idempotente (une commande par clé), par ordre de création.
 * Chaque tentative est journalisée ; les échecs sont marqués FAILED
 * avec le prochain essai automatique en backoff exponentiel.
 * Le serveur reste la seule autorité : un brouillon ne devient une
 * commande officielle qu'après confirmation de la transaction (§15.2).
 */
export async function syncPendingDraftsNow(
  p: SyncPendingDraftsParams,
): Promise<{ synced: number; failed: number }> {
  const { activeStationId, user, actorDisplayName, syncingDrafts, setSyncingDrafts, refreshPendingDrafts, includeFailed } =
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
    const selected = selectDraftsToSync(drafts, Date.now(), { includeFailed });
    for (const draft of selected) {
      const attempts = draft.attempts + 1;
      try {
        await offlineDb.pendingDrafts
          .where('idempotencyKey')
          .equals(draft.idempotencyKey)
          .modify((d) => {
            d.syncStatus = 'SYNCING';
            d.attempts = attempts;
            delete d.nextAttemptAtMs;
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
          vehicleId: draft.vehicleId,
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
        await logSyncJournal({
          stationId: activeStationId,
          idempotencyKey: draft.idempotencyKey,
          result: 'SYNCED',
          attempts,
          atMs: Date.now(),
        });
        // A6 finitions : même création best-effort du véhicule au rejeu
        // d'un brouillon saisi librement pour un client existant.
        if (
          draft.customerId &&
          !draft.vehicleId &&
          (draft.registrationNumber || draft.vehicleLabel !== draft.vehicleCategoryName)
        ) {
          try {
            await createVehicleIfAbsent(activeStationId, {
              customerId: draft.customerId,
              vehicleCategoryId: draft.vehicleCategoryId,
              registrationNumber: draft.registrationNumber,
              brand: draft.vehicleLabel,
            });
          } catch {
            // Ignoré : la commande est déjà confirmée côté serveur.
          }
        }
      } catch (err) {
        failed++;
        const message = err instanceof Error ? err.message : 'Erreur de synchronisation';
        await offlineDb.pendingDrafts.update(draft.idempotencyKey, {
          syncStatus: 'FAILED',
          attempts,
          lastError: message,
          nextAttemptAtMs: Date.now() + backoffDelayMs(attempts),
        });
        await logSyncJournal({
          stationId: activeStationId,
          idempotencyKey: draft.idempotencyKey,
          result: 'FAILED',
          error: message,
          attempts,
          atMs: Date.now(),
        });
      }
    }
    await refreshPendingDrafts();
  } finally {
    setSyncingDrafts(false);
  }
  return { synced, failed };
}
