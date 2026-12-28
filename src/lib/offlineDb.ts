import Dexie, { type Table } from 'dexie';
import type { OrderServiceSnapshot, PriorityLevel } from '../types/domain';

export interface PendingWashDraft {
  idempotencyKey: string;
  stationId: string;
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
  createdByName?: string;
  createdAtMs: number;
  syncStatus: 'PENDING' | 'SYNCING' | 'FAILED';
  lastError?: string;
  attempts: number;
}

export interface CachedSnapshot {
  key: string;
  payload: unknown;
  updatedAtMs: number;
}

class LavoFlowOfflineDB extends Dexie {
  pendingDrafts!: Table<PendingWashDraft, string>;
  cache!: Table<CachedSnapshot, string>;

  constructor() {
    super('lavoflow_offline_v1');
    this.version(1).stores({
      pendingDrafts: 'idempotencyKey, stationId, syncStatus, createdAtMs',
      cache: 'key, updatedAtMs',
    });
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
