/**
 * Rejeu émulateur — réaffectation et quarts de travail (§19).
 * Un laveur déjà affecté et conservé n'est jamais bloqué par une fin de
 * quart en cours de lavage ; un nouveau laveur hors poste est refusé.
 */
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { doc, getDoc } from 'firebase/firestore';
import { reassignOrderResourcesAtomic } from '../src/services/operations/reassignResources';
import {
  asFirestore,
  cleanupTestEnv,
  defaultSnapshot,
  offShiftSchedule,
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

/** Commande ASSIGNED sur bay-1 avec emp-1 déjà affecté (compteur à 1). */
async function seedAssignedOrder(): Promise<void> {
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
  await seedBay(env, 'bay-2');
  await seedEmployee(env, 'emp-1', {
    status: 'BUSY',
    currentAssignmentCount: 1,
    schedule: offShiftSchedule(),
  });
  await seedEmployee(env, 'emp-2', { firstName: 'Awa', schedule: offShiftSchedule() });
  await seedAssignment(env, 'asg-1', {
    workerIds: ['emp-1'],
    workerNames: ['Koffi emp-1'],
  });
  await seedOrder(env, 'ord-1', {
    status: 'ASSIGNED',
    servicesSnapshot: [defaultSnapshot()],
    assignedAtMs: Date.now(),
    activeAssignmentId: 'asg-1',
    activeBayId: 'bay-1',
    activeBayName: 'Baie bay-1',
    activeWorkerIds: ['emp-1'],
    activeWorkerNames: ['Koffi emp-1'],
  });
}

function reassign(bayId: string, workerIds: string[]) {
  return reassignOrderResourcesAtomic({
    stationId: STATION_ID,
    orderId: 'ord-1',
    bayId,
    workerIds,
    allocationMode: 'MANUAL',
    reason: 'Rejeu émulateur quarts',
    userId: OWNER_UID,
    userName: OWNER_NAME,
  });
}

describe('reassignOrderResourcesAtomic — quarts (émulateur)', () => {
  it('refuse l’ajout d’un nouveau laveur hors poste', async () => {
    await seedAssignedOrder();

    await expect(reassign('bay-2', ['emp-2'])).rejects.toThrow(/pas en poste/);
    const order = await readDoc('stations', STATION_ID, 'washOrders', 'ord-1');
    expect(order.activeBayId).toBe('bay-1');
  });

  it('conserve un laveur déjà affecté même hors poste (fin de quart en cours)', async () => {
    await seedAssignedOrder();

    await reassign('bay-1', ['emp-1']);

    const order = await readDoc('stations', STATION_ID, 'washOrders', 'ord-1');
    expect(order.activeBayId).toBe('bay-1');
    expect(order.activeWorkerIds).toEqual(['emp-1']);
    const oldAssignment = await readDoc('stations', STATION_ID, 'assignments', 'asg-1');
    expect(oldAssignment.status).toBe('REASSIGNED');
  });
});
