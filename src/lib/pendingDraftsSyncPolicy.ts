import type { PendingWashDraft } from './offlineDb';

/**
 * Politique de synchronisation des brouillons hors ligne (§15.2) :
 * sélection des brouillons éligibles, plafond de tentatives
 * automatiques et backoff exponentiel entre réessais.
 * Fonctions pures, testées dans `pendingDraftsSyncPolicy.test.ts`.
 */

/** Nombre maximal de tentatives automatiques avant échec définitif manuel. */
export const MAX_SYNC_ATTEMPTS = 5;

const BASE_BACKOFF_MS = 30_000;
const MAX_BACKOFF_MS = 5 * 60_000;

/**
 * Délai avant le prochain essai automatique après `attemptsSoFar`
 * tentatives : 30 s, 1 min, 2 min, 4 min, puis plafond 5 min.
 */
export function backoffDelayMs(attemptsSoFar: number): number {
  const exp = Math.max(0, attemptsSoFar - 1);
  return Math.min(MAX_BACKOFF_MS, BASE_BACKOFF_MS * 2 ** exp);
}

export interface DraftSelectionOptions {
  /** true = synchronisation manuelle : tout brouillon est rejoué, échecs inclus. */
  includeFailed: boolean;
}

/**
 * Sélectionne les brouillons à jouer, triés FIFO (création croissante).
 * Mode automatique : PENDING, brouillons SYNCING interrompus (crash) et
 * FAILED dont le backoff est écoulé, sous le plafond de tentatives.
 * Mode manuel : tout est sélectionné (décision explicite de l'utilisateur).
 */
export function selectDraftsToSync(
  drafts: PendingWashDraft[],
  nowMs: number,
  options: DraftSelectionOptions,
): PendingWashDraft[] {
  const eligible = drafts.filter((d) => {
    if (options.includeFailed) return true;
    if (d.attempts >= MAX_SYNC_ATTEMPTS) return false;
    if (d.nextAttemptAtMs && d.nextAttemptAtMs > nowMs) return false;
    return true;
  });
  return [...eligible].sort((a, b) => a.createdAtMs - b.createdAtMs);
}
