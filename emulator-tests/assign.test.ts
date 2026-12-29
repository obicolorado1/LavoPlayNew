/**
 * Rejeu émulateur — affectation atomique (A1/§8.6, A2/§17).
 * Les services réels tournent contre l'émulateur : la transaction doit
 * revérifier baie, équipements, compétences/niveaux, quarts et capacité,
 * et la concurrence ne doit jamais produire de double occupation.
 */
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { doc, getDoc } from 'firebase/firestore';
import { assignOrderResourcesAtomic } from '../src/services/operations/assignResources';
import {
  asFirestore,
  cleanupTestEnv,
  defaultSnapshot,
  offShiftSchedule,
  OWNER_NAME,
  OWNER_UID,
  resetAndActivate,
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

function assign(
  orderId: string,
  bayId: string,
  workerIds: string[],
  extra: { overrideReason?: string } = {},
) {
  return assignOrderResourcesAtomic({
    stationId: STATION_ID,
    orderId,
    bayId,
    workerIds,
    allocationMode: 'MANUAL',
    userId: OWNER_UID,
    userName: OWNER_NAME,
    ...extra,
  });
}

describe('assignOrderResourcesAtomic (émulateur)', () => {
  it('affecte une commande compatible : commande ASSIGNED, baie RESERVED, laveur BUSY', async () => {
    await seedBay(env, 'bay-1');
    await seedEmployee(env, 'emp-1');
    await seedOrder(env, 'ord-1', {
      servicesSnapshot: [defaultSnapshot({ requiredEquipmentIds: ['steam'] })],
    });

    await assign('ord-1', 'bay-1', ['emp-1']);

    const order = await readDoc('stations', STATION_ID, 'washOrders', 'ord-1');
    expect(order.status).toBe('ASSIGNED');
    expect(order.activeBayId).toBe('bay-1');
    expect(order.activeWorkerIds).toEqual(['emp-1']);
    const bay = await readDoc('stations', STATION_ID, 'bays', 'bay-1');
    expect(bay.status).toBe('RESERVED');
    expect(bay.currentWashOrderId).toBe('ord-1');
    const worker = await readDoc('stations', STATION_ID, 'employees', 'emp-1');
    expect(worker.status).toBe('BUSY');
    expect(worker.currentAssignmentCount).toBe(1);
  });

  it('refuse en transaction une baie sans l’équipement requis (snapshot figé)', async () => {
    await seedBay(env, 'bay-1', { equipmentIds: ['vacuum'] });
    await seedEmployee(env, 'emp-1');
    await seedOrder(env, 'ord-1', {
      servicesSnapshot: [defaultSnapshot({ requiredEquipmentIds: ['steam'] })],
    });

    await expect(assign('ord-1', 'bay-1', ['emp-1'])).rejects.toThrow(/Équipement requis manquant/);
    const order = await readDoc('stations', STATION_ID, 'washOrders', 'ord-1');
    expect(order.status).toBe('QUEUED');
    const bay = await readDoc('stations', STATION_ID, 'bays', 'bay-1');
    expect(bay.status).toBe('AVAILABLE');
  });

  it('refuse un niveau insuffisant sans motif, accepte avec dérogation motivée tracée', async () => {
    await seedBay(env, 'bay-1');
    await seedEmployee(env, 'emp-1', { skillLevels: { 'srv-ext': 1 } });
    await seedOrder(env, 'ord-1', {
      servicesSnapshot: [defaultSnapshot({ requiredSkillLevel: 2 })],
    });

    await expect(assign('ord-1', 'bay-1', ['emp-1'])).rejects.toThrow(/Niveau insuffisant/);

    await assign('ord-1', 'bay-1', ['emp-1'], {
      overrideReason: 'Sous-effectif exceptionnel ce jour',
    });
    const order = await readDoc('stations', STATION_ID, 'washOrders', 'ord-1');
    expect(order.status).toBe('ASSIGNED');
    const assignment = await readDoc(
      'stations', STATION_ID, 'assignments', String(order.activeAssignmentId),
    );
    expect(assignment.overrideReason).toBe('Sous-effectif exceptionnel ce jour');
  });

  it('refuse un laveur hors de son quart de travail, même avec dérogation', async () => {
    await seedBay(env, 'bay-1');
    await seedEmployee(env, 'emp-1', { schedule: offShiftSchedule() });
    await seedOrder(env, 'ord-1');

    await expect(
      assign('ord-1', 'bay-1', ['emp-1'], { overrideReason: 'Motif de dérogation valide' }),
    ).rejects.toThrow(/pas en poste/);
  });

  it('borne d’équipe bloquante : une dérogation ne permet pas une équipe trop petite', async () => {
    await seedBay(env, 'bay-1');
    await seedEmployee(env, 'emp-1');
    await seedOrder(env, 'ord-1', {
      servicesSnapshot: [defaultSnapshot({ requiredTeamSizeMin: 2, requiredTeamSizeMax: 3 })],
    });

    await expect(
      assign('ord-1', 'bay-1', ['emp-1'], { overrideReason: 'Motif de dérogation valide' }),
    ).rejects.toThrow(/Équipe trop petite/);
  });

  it('concurrence : deux affectations simultanées sur la même baie — une seule gagne', async () => {
    await seedBay(env, 'bay-1');
    await seedEmployee(env, 'emp-1');
    await seedEmployee(env, 'emp-2', { firstName: 'Awa' });
    await seedOrder(env, 'ord-1');
    await seedOrder(env, 'ord-2', { ticketNumber: 'LAV-2026-0002', queueSequence: 2 });

    const results = await Promise.allSettled([
      assign('ord-1', 'bay-1', ['emp-1']),
      assign('ord-2', 'bay-1', ['emp-2']),
    ]);

    const fulfilled = results.filter((r) => r.status === 'fulfilled');
    const rejected = results.filter((r) => r.status === 'rejected');
    expect(fulfilled).toHaveLength(1);
    expect(rejected).toHaveLength(1);

    const bay = await readDoc('stations', STATION_ID, 'bays', 'bay-1');
    expect(bay.status).toBe('RESERVED');
    const winnerId = String(bay.currentWashOrderId);
    const loserId = winnerId === 'ord-1' ? 'ord-2' : 'ord-1';
    expect((await readDoc('stations', STATION_ID, 'washOrders', winnerId)).status).toBe('ASSIGNED');
    expect((await readDoc('stations', STATION_ID, 'washOrders', loserId)).status).toBe('QUEUED');
  });

  it('concurrence : même laveur (capacité 1) sur deux baies — une seule gagne', async () => {
    await seedBay(env, 'bay-1');
    await seedBay(env, 'bay-2');
    await seedEmployee(env, 'emp-1', { maxConcurrentAssignments: 1 });
    await seedOrder(env, 'ord-1');
    await seedOrder(env, 'ord-2', { ticketNumber: 'LAV-2026-0002', queueSequence: 2 });

    const results = await Promise.allSettled([
      assign('ord-1', 'bay-1', ['emp-1']),
      assign('ord-2', 'bay-2', ['emp-1']),
    ]);

    expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
    expect(results.filter((r) => r.status === 'rejected')).toHaveLength(1);
    const worker = await readDoc('stations', STATION_ID, 'employees', 'emp-1');
    expect(worker.currentAssignmentCount).toBe(1);
  });
});
