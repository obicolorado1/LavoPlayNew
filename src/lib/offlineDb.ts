import Dexie, { type Table } from 'dexie';
import type { OrderServiceSnapshot, PriorityLevel } from '../types/domain';

export interface PendingWashDraft {
  idempotencyKey: string;
  stationId: string;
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
  createdByName?: string;
  createdAtMs: number;
  syncStatus: 'PENDING' | 'SYNCING' | 'FAILED';
  lastError?: string;
  attempts: number;
  /** Prochain essai automatique autorisé (backoff §15.2), si applicable. */
  nextAttemptAtMs?: number;
}

/** Entrée du journal de synchronisation (§15.2) : trace chaque tentative. */
export interface SyncJournalEntry {
  id?: number;
  stationId: string;
  idempotencyKey: string;
  result: 'SYNCED' | 'FAILED';
  error?: string;
  attempts: number;
  atMs: number;
}

export interface CachedSnapshot {
  key: string;
  payload: unknown;
  updatedAtMs: number;
}

class LavoFlowOfflineDB extends Dexie {
  pendingDrafts!: Table<PendingWashDraft, string>;
  cache!: Table<CachedSnapshot, string>;
  syncJournal!: Table<SyncJournalEntry, number>;

  constructor() {
    super('lavoflow_offline_v1');
    this.version(1).stores({
      pendingDrafts: 'idempotencyKey, stationId, syncStatus, createdAtMs',
      cache: 'key, updatedAtMs',
    });
    // v2 (Phase 9) : journal de synchronisation, tables v1 inchangées.
    this.version(2).stores({
      pendingDrafts: 'idempotencyKey, stationId, syncStatus, createdAtMs',
      cache: 'key, updatedAtMs',
      syncJournal: '++id, stationId, atMs',
    });
  }
}

const SYNC_JOURNAL_MAX_PER_STATION = 200;

/** Journalise une tentative de synchronisation (best-effort, borné par station). */
export async function logSyncJournal(entry: SyncJournalEntry): Promise<void> {
  try {
    await offlineDb.syncJournal.add(entry);
    const excess =
      (await offlineDb.syncJournal.where('stationId').equals(entry.stationId).count()) -
      SYNC_JOURNAL_MAX_PER_STATION;
    if (excess > 0) {
      const keys = await offlineDb.syncJournal
        .where('stationId')
        .equals(entry.stationId)
        .primaryKeys();
      await offlineDb.syncJournal.bulkDelete(keys.slice(0, excess));
    }
  } catch {
    // Le journal ne doit jamais bloquer la synchronisation.
  }
}

export const offlineDb = new LavoFlowOfflineDB();

export async function saveCache(key: string, payload: unknown): Promise<void> {
  try {
    await offlineDb.cache.put({ key, payload, updatedAtMs: Date.now() });
  } catch {
    // Ignore IndexedDB quota/privacy mode errors silently
  }
}

export async function readCache<T>(key: string): Promise<T | null> {
  try {
    const row = await offlineDb.cache.get(key);
    return row ? (row.payload as T) : null;
  } catch {
    return null;
  }
}
