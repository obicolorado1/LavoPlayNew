/**
 * Rejeu émulateur — validateurs Firestore (A2).
 * Vérifie, sur les vraies règles déployables, les champs ajoutés par les
 * phases §19/A6 : équipements structurés, niveaux de compétence, quarts
 * de travail, compteur de visites véhicule, dérogation d'affectation.
 */
import { afterAll, beforeAll, beforeEach, describe, it, vi } from 'vitest';
import { assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import { doc, getDoc, increment, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import {
  asFirestore,
  cleanupTestEnv,
  OWNER_UID,
  resetAndActivate,
  seedBase,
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

const ownerDb = () => asFirestore(env.authenticatedContext(OWNER_UID, { email_verified: true }));

function validEmployee(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    firstName: 'Test',
    lastName: 'Emulateur',
    status: 'AVAILABLE',
    skillServiceIds: ['srv-ext'],
    maxConcurrentAssignments: 1,
    currentAssignmentCount: 0,
    isActive: true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    ...overrides,
  };
}

function validBay(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    name: 'Baie test',
    code: 'BT01',
    vehicleSizeLimit: 'XL',
    status: 'AVAILABLE',
    isActive: true,
    compatibleServiceCategoryIds: ['sc-ext'],
    compatibleVehicleCategoryIds: ['vc-suv'],
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    ...overrides,
  };
}

function validService(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    categoryId: 'sc-ext',
    name: 'Lavage extérieur',
    estimatedDurationMinutes: 20,
    requiredTeamSizeMin: 1,
    requiredTeamSizeMax: 2,
    basePriceXof: 2500,
    isActive: true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    ...overrides,
  };
}

describe('règles Firestore — champs §19/A6 (émulateur)', () => {
  it('employé avec skillLevels et schedule valides : accepté', async () => {
    await assertSucceeds(
      setDoc(doc(ownerDb(), 'stations', STATION_ID, 'employees', 'emp-ok'), validEmployee({
        skillLevels: { 'srv-ext': 2 },
        schedule: { workDays: [1, 2, 3, 4, 5], startHour: 8, endHour: 17 },
      })),
    );
  });

  it('employé avec un schedule de plus de 3 clés : refusé', async () => {
    await assertFails(
      setDoc(doc(ownerDb(), 'stations', STATION_ID, 'employees', 'emp-ko'), validEmployee({
        schedule: { workDays: [1], startHour: 8, endHour: 17, pauseStartHour: 12 },
      })),
    );
  });

  it('baie avec equipmentIds structurés : acceptée ; equipmentIds non-liste : refusé', async () => {
    await assertSucceeds(
      setDoc(doc(ownerDb(), 'stations', STATION_ID, 'bays', 'bay-ok'), validBay({
        equipmentIds: ['steam', 'vacuum'],
      })),
    );
    await assertFails(
      setDoc(doc(ownerDb(), 'stations', STATION_ID, 'bays', 'bay-ko'), validBay({
        equipmentIds: 'steam',
      })),
    );
  });

  it('prestation avec requiredEquipmentIds et requiredSkillLevel 1-3 : acceptée ; niveau 5 : refusé', async () => {
    await assertSucceeds(
      setDoc(doc(ownerDb(), 'stations', STATION_ID, 'services', 'srv-ok'), validService({
        requiredEquipmentIds: ['steam'],
        requiredSkillLevel: 2,
      })),
    );
    await assertFails(
      setDoc(doc(ownerDb(), 'stations', STATION_ID, 'services', 'srv-ko'), validService({
        requiredSkillLevel: 5,
      })),
    );
  });

  it('véhicule : visitCount négatif refusé, incrément best-effort accepté', async () => {
    const vehicleRef = doc(ownerDb(), 'stations', STATION_ID, 'vehicles', 'veh-1');
    await assertFails(
      setDoc(vehicleRef, {
        vehicleCategoryId: 'vc-suv',
        visitCount: -1,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }),
    );
    await assertSucceeds(
      setDoc(vehicleRef, {
        vehicleCategoryId: 'vc-suv',
        visitCount: 3,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }),
    );
    await assertSucceeds(
      updateDoc(vehicleRef, { visitCount: increment(1), updatedAt: serverTimestamp() }),
    );
  });

  it('affectation : overrideReason ≤ 240 accepté, > 240 refusé', async () => {
    const base = {
      washOrderId: 'ord-1',
      ticketNumber: 'LAV-2026-0001',
      bayId: 'bay-1',
      bayName: 'Baie 1',
      workerIds: ['emp-1'],
      workerNames: ['Koffi emp-1'],
      allocationMode: 'MANUAL',
      status: 'ACTIVE',
      assignedBy: OWNER_UID,
      assignedAtMs: Date.now(),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await assertSucceeds(
      setDoc(doc(ownerDb(), 'stations', STATION_ID, 'assignments', 'asg-ok'), {
        ...base,
        overrideReason: 'Sous-effectif exceptionnel ce jour',
      }),
    );
    await assertFails(
      setDoc(doc(ownerDb(), 'stations', STATION_ID, 'assignments', 'asg-ko'), {
        ...base,
        overrideReason: 'x'.repeat(241),
      }),
    );
  });

  it('catégorie véhicule avec icon/imageUrl : acceptée ; icon > 16 caractères refusé', async () => {
    const base = {
      name: 'Coupé', sizeClass: 'M', sortOrder: 9, isActive: true,
      createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
    };
    await assertSucceeds(
      setDoc(doc(ownerDb(), 'stations', STATION_ID, 'vehicleCategories', 'vc-ok'), {
        ...base, icon: '🚗', imageUrl: 'https://example.com/coupe.jpg',
      }),
    );
    await assertFails(
      setDoc(doc(ownerDb(), 'stations', STATION_ID, 'vehicleCategories', 'vc-ko'), {
        ...base, icon: 'x'.repeat(17),
      }),
    );
  });

  it('lecture non authentifiée refusée', async () => {
    const anonDb = asFirestore(env.unauthenticatedContext());
    await assertFails(getDoc(doc(anonDb, 'stations', STATION_ID, 'bays', 'bay-1')));
  });
});
