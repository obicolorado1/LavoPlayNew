import { describe, expect, it } from 'vitest';
import type { PendingWashDraft } from '../../lib/offlineDb';
import {
  backoffDelayMs,
  MAX_SYNC_ATTEMPTS,
  selectDraftsToSync,
} from '../../lib/pendingDraftsSyncPolicy';

function makeDraft(overrides: Partial<PendingWashDraft> = {}): PendingWashDraft {
  return {
    idempotencyKey: 'ord_test',
    stationId: 'st_1',
    customerName: 'Client Test',
    customerPhone: '+225 0102030405',
    vehicleCategoryId: 'vc_1',
    vehicleCategoryName: 'Berline',
    vehicleLabel: 'Toyota Corolla',
    registrationNumber: 'AB-123-CD',
    priority: 'NORMAL',
    priorityReason: '',
    servicesSnapshot: [],
    subtotalXof: 3000,
    discountXof: 0,
    totalXof: 3000,
    estimatedDurationMinutes: 30,
    notes: '',
    createdAtMs: 1_000,
    syncStatus: 'PENDING',
    attempts: 0,
    ...overrides,
  };
}

describe('backoffDelayMs', () => {
  it('progresse exponentiellement puis plafonne à 5 minutes', () => {
    expect(backoffDelayMs(1)).toBe(30_000);
    expect(backoffDelayMs(2)).toBe(60_000);
    expect(backoffDelayMs(3)).toBe(120_000);
    expect(backoffDelayMs(4)).toBe(240_000);
    expect(backoffDelayMs(5)).toBe(300_000);
    expect(backoffDelayMs(12)).toBe(300_000);
  });

  it('traite 0 tentative comme la première', () => {
    expect(backoffDelayMs(0)).toBe(30_000);
  });
});

describe('selectDraftsToSync — mode automatique', () => {
  const now = 100_000;

  it('sélectionne un brouillon PENDING frais', () => {
    const d = makeDraft();
    expect(selectDraftsToSync([d], now, { includeFailed: false })).toEqual([d]);
  });

  it('exclut un FAILED dont le backoff n\'est pas écoulé', () => {
    const d = makeDraft({ syncStatus: 'FAILED', attempts: 2, nextAttemptAtMs: now + 60_000 });
    expect(selectDraftsToSync([d], now, { includeFailed: false })).toEqual([]);
  });

  it('inclut un FAILED dont le backoff est écoulé', () => {
    const d = makeDraft({ syncStatus: 'FAILED', attempts: 2, nextAttemptAtMs: now - 1 });
    expect(selectDraftsToSync([d], now, { includeFailed: false })).toEqual([d]);
  });

  it('exclut les brouillons au plafond de tentatives automatiques', () => {
    const d = makeDraft({
      syncStatus: 'FAILED',
      attempts: MAX_SYNC_ATTEMPTS,
      nextAttemptAtMs: now - 60_000,
    });
    expect(selectDraftsToSync([d], now, { includeFailed: false })).toEqual([]);
  });

  it('inclut un brouillon SYNCING interrompu (crash pendant l\'envoi)', () => {
    const d = makeDraft({ syncStatus: 'SYNCING', attempts: 1 });
    expect(selectDraftsToSync([d], now, { includeFailed: false })).toEqual([d]);
  });

  it('trie FIFO par date de création', () => {
    const a = makeDraft({ idempotencyKey: 'ord_b', createdAtMs: 3_000 });
    const b = makeDraft({ idempotencyKey: 'ord_a', createdAtMs: 1_000 });
    const c = makeDraft({ idempotencyKey: 'ord_c', createdAtMs: 2_000 });
    const selected = selectDraftsToSync([a, b, c], now, { includeFailed: false });
    expect(selected.map((d) => d.idempotencyKey)).toEqual(['ord_a', 'ord_c', 'ord_b']);
  });
});

describe('selectDraftsToSync — mode manuel', () => {
  const now = 100_000;

  it('inclut les FAILED même au plafond et avec backoff futur', () => {
    const d = makeDraft({
      syncStatus: 'FAILED',
      attempts: MAX_SYNC_ATTEMPTS + 3,
      nextAttemptAtMs: now + 300_000,
    });
    expect(selectDraftsToSync([d], now, { includeFailed: true })).toEqual([d]);
  });

  it('retourne une liste vide sans brouillon', () => {
    expect(selectDraftsToSync([], now, { includeFailed: false })).toEqual([]);
    expect(selectDraftsToSync([], now, { includeFailed: true })).toEqual([]);
  });
});
