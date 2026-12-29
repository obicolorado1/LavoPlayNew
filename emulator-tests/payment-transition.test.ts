/**
 * Rejeu émulateur — caisse et workflow (Phases 6-7, A2).
 * Garde-fous d'encaissement revérifiés en transaction ; transitions
 * d'état appliquées une seule fois, jamais hors machine à états.
 */
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { doc, getDoc } from 'firebase/firestore';
import { recordPaymentAtomic } from '../src/services/finance/recordPayment';
import { transitionWashOrderAtomic } from '../src/services/operations/transitionOrder';
import {
  asFirestore,
  cleanupTestEnv,
  OWNER_NAME,
  OWNER_UID,
  resetAndActivate,
  seedAssignment,
  seedBase,
  seedBay,
  seedEmployee,
  seedOrder,
  STATION_ID,
  type RulesTestEnvironment,
} from './setup';

let env: RulesTestEnvironment;

beforeAll(async () => {
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
  env = await resetAndActivate();
});

afterAll(async () => {
  vi.restoreAllMocks();
  await cleanupTestEnv();
});

beforeEach(async () => {
  env = await resetAndActivate();
  await seedBase(env);
});

const db = () => asFirestore(env.authenticatedContext(OWNER_UID, { email_verified: true }));

async function readDoc(...segments: [string, ...string[]]): Promise<Record<string, unknown>> {
  const snap = await getDoc(doc(db(), ...segments));
  if (!snap.exists()) throw new Error(`Document absent : ${segments.join('/')}`);
  return snap.data() as Record<string, unknown>;
}

describe('recordPaymentAtomic (émulateur)', () => {
  it('encaisse le reste dû, passe la commande PAID et émet un reçu séquentiel', async () => {
    await seedOrder(env, 'ord-1', { amountPaidXof: 1000, paymentStatus: 'PARTIAL' });

    const result = await recordPaymentAtomic({
      stationId: STATION_ID,
      washOrderId: 'ord-1',
      amountXof: 1500,
      paymentMethod: 'CASH',
      userId: OWNER_UID,
      userName: OWNER_NAME,
    });

    expect(result.receiptNumber).toMatch(/^REC-\d{4}-0001$/);
    const order = await readDoc('stations', STATION_ID, 'washOrders', 'ord-1');
    expect(order.amountPaidXof).toBe(2500);
    expect(order.paymentStatus).toBe('PAID');
    const station = await readDoc('stations', STATION_ID);
    expect(station.nextReceiptSequence).toBe(2);
  });

  it('refuse un sur-paiement au-delà du reste dû', async () => {
    await seedOrder(env, 'ord-1', { amountPaidXof: 2000, paymentStatus: 'PARTIAL' });

    await expect(
      recordPaymentAtomic({
        stationId: STATION_ID,
        washOrderId: 'ord-1',
        amountXof: 501,
        paymentMethod: 'CASH',
        userId: OWNER_UID,
        userName: OWNER_NAME,
      }),
    ).rejects.toThrow(/reste dû|payé|dépasse/i);
    const order = await readDoc('stations', STATION_ID, 'washOrders', 'ord-1');
    expect(order.amountPaidXof).toBe(2000);
  });

  it('refuse tout encaissement sur une commande annulée', async () => {
    await seedOrder(env, 'ord-1', { status: 'CANCELLED' });

    await expect(
      recordPaymentAtomic({
        stationId: STATION_ID,
        washOrderId: 'ord-1',
        amountXof: 500,
        paymentMethod: 'CASH',
        userId: OWNER_UID,
        userName: OWNER_NAME,
      }),
    ).rejects.toThrow(/annul/i);
  });
});

describe('transitionWashOrderAtomic (émulateur)', () => {
  it('démarre le lavage : commande IN_PROGRESS, baie OCCUPIED', async () => {
    await seedBay(env, 'bay-1', {
      status: 'RESERVED',
      currentWashOrderId: 'ord-1',
      currentTicketNumber: 'LAV-2026-0001',
      currentVehicleLabel: 'Toyota RAV4',
      currentRegistration: 'CI-0001',
      currentWorkerNames: ['Koffi emp-1'],
      assignedAtMs: Date.now(),
      startedAtMs: 0,
      estimatedDurationMinutes: 20,
    });
    await seedEmployee(env, 'emp-1', { status: 'BUSY', currentAssignmentCount: 1 });
    await seedAssignment(env, 'asg-1');
    await seedOrder(env, 'ord-1', {
      status: 'ASSIGNED',
      assignedAtMs: Date.now(),
      activeAssignmentId: 'asg-1',
      activeBayId: 'bay-1',
      activeBayName: 'Baie bay-1',
      activeWorkerIds: ['emp-1'],
      activeWorkerNames: ['Koffi emp-1'],
    });

    await transitionWashOrderAtomic({
      stationId: STATION_ID,
      orderId: 'ord-1',
      targetStatus: 'IN_PROGRESS',
      userId: OWNER_UID,
      userName: OWNER_NAME,
    });

    const order = await readDoc('stations', STATION_ID, 'washOrders', 'ord-1');
    expect(order.status).toBe('IN_PROGRESS');
    expect(Number(order.startedAtMs)).toBeGreaterThan(0);
    const bay = await readDoc('stations', STATION_ID, 'bays', 'bay-1');
    expect(bay.status).toBe('OCCUPIED');
  });

  it('refuse une transition hors machine à états (QUEUED → IN_PROGRESS)', async () => {
    await seedOrder(env, 'ord-1');

    await expect(
      transitionWashOrderAtomic({
        stationId: STATION_ID,
        orderId: 'ord-1',
        targetStatus: 'IN_PROGRESS',
        userId: OWNER_UID,
        userName: OWNER_NAME,
      }),
    ).rejects.toThrow(/Transition interdite/);
  });
});
