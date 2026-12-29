/**
 * Infrastructure du rejeu émulateur (A2 / Phase 10 §3).
 *
 * Ces tests ne tournent PAS avec `npm test` : ils exigent les émulateurs
 * Firestore/Auth locaux (Java ≥ 21 sur le poste). Lancement en une commande :
 *   npm run test:emulator
 * (voir docs/PHASE_10_QA.md §3). Projet démo jetable : aucun accès au
 * projet de production.
 */
import { readFileSync } from 'node:fs';
import {
  initializeTestEnvironment,
  type RulesTestContext,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import { doc, setDoc, Timestamp, type Firestore } from 'firebase/firestore';
import { __setDbForEmulatorTests } from '../src/lib/firebase';

export type { RulesTestEnvironment };

export const STATION_ID = 'station-emu-1';
export const OWNER_UID = 'owner-emu-1';
export const OWNER_NAME = 'Owner Emulateur';

let envPromise: Promise<RulesTestEnvironment> | null = null;

export function getTestEnv(): Promise<RulesTestEnvironment> {
  envPromise ??= initializeTestEnvironment({
    projectId: 'demo-lavoplay',
    firestore: {
      host: '127.0.0.1',
      port: 8080,
      rules: readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8'),
    },
  });
  return envPromise;
}

/** Instance modulaire (les services) à partir d'un contexte de test. */
export function asFirestore(context: RulesTestContext): Firestore {
  return context.firestore() as unknown as Firestore;
}

export function ownerContext(env: RulesTestEnvironment): RulesTestContext {
  return env.authenticatedContext(OWNER_UID, {
    email: 'owner@lavoplay-emu.local',
    email_verified: true,
  });
}

/**
 * Pointe les services transactionnels (qui importent le singleton `db`)
 * vers l'instance émulateur authentifiée OWNER, puis vide la base.
 */
export async function resetAndActivate(): Promise<RulesTestEnvironment> {
  const env = await getTestEnv();
  await env.clearFirestore();
  __setDbForEmulatorTests(asFirestore(ownerContext(env)));
  return env;
}

export async function cleanupTestEnv(): Promise<void> {
  if (envPromise) await (await envPromise).cleanup();
}

type DocData = Record<string, unknown>;

async function adminWrite(
  env: RulesTestEnvironment,
  segments: [string, ...string[]],
  data: DocData,
): Promise<void> {
  await env.withSecurityRulesDisabled(async (context) => {
    await setDoc(doc(asFirestore(context), ...segments), data);
  });
}

const now = (): Timestamp => Timestamp.now();

/** Station + membre OWNER + catégorie véhicule SUV (prérequis des règles). */
export async function seedBase(env: RulesTestEnvironment): Promise<void> {
  await adminWrite(env, ['stations', STATION_ID], {
    name: 'Station Emulateur',
    currency: 'XOF',
    queueAlertMinutes: 30,
    allocationMode: 'ASSISTED',
    nextQueueSequence: 10,
    nextTicketSequence: 10,
    nextReceiptSequence: 1,
    ownerId: OWNER_UID,
    createdAt: now(),
    updatedAt: now(),
  });
  await adminWrite(env, ['stations', STATION_ID, 'members', OWNER_UID], {
    userId: OWNER_UID,
    displayName: OWNER_NAME,
    role: 'OWNER',
    status: 'ACTIVE',
    createdAt: now(),
    updatedAt: now(),
  });
  await adminWrite(env, ['stations', STATION_ID, 'vehicleCategories', 'vc-suv'], {
    name: 'SUV',
    sizeClass: 'L',
    sortOrder: 3,
    isActive: true,
    createdAt: now(),
    updatedAt: now(),
  });
}

export async function seedBay(
  env: RulesTestEnvironment,
  id: string,
  overrides: DocData = {},
): Promise<void> {
  await adminWrite(env, ['stations', STATION_ID, 'bays', id], {
    name: `Baie ${id}`,
    code: id.toUpperCase().slice(0, 20),
    vehicleSizeLimit: 'XL',
    status: 'AVAILABLE',
    isActive: true,
    compatibleServiceCategoryIds: ['sc-ext'],
    compatibleVehicleCategoryIds: ['vc-suv'],
    equipmentIds: ['steam', 'vacuum'],
    createdAt: now(),
    updatedAt: now(),
    ...overrides,
  });
}

export async function seedEmployee(
  env: RulesTestEnvironment,
  id: string,
  overrides: DocData = {},
): Promise<void> {
  await adminWrite(env, ['stations', STATION_ID, 'employees', id], {
    firstName: 'Koffi',
    lastName: id,
    status: 'AVAILABLE',
    skillServiceIds: ['srv-ext'],
    maxConcurrentAssignments: 2,
    currentAssignmentCount: 0,
    isActive: true,
    createdAt: now(),
    updatedAt: now(),
    ...overrides,
  });
}

export function defaultSnapshot(overrides: DocData = {}): DocData {
  return {
    serviceId: 'srv-ext',
    categoryId: 'sc-ext',
    serviceName: 'Lavage extérieur',
    categoryName: 'Extérieur',
    unitPriceXof: 2500,
    durationMinutes: 20,
    requiredTeamSizeMin: 1,
    requiredTeamSizeMax: 2,
    options: [],
    subtotalXof: 2500,
    ...overrides,
  };
}

export async function seedOrder(
  env: RulesTestEnvironment,
  id: string,
  overrides: DocData = {},
): Promise<void> {
  await adminWrite(env, ['stations', STATION_ID, 'washOrders', id], {
    ticketNumber: 'LAV-2026-0001',
    status: 'QUEUED',
    paymentStatus: 'UNPAID',
    queueSequence: 1,
    priority: 'NORMAL',
    vehicleCategoryId: 'vc-suv',
    vehicleCategoryName: 'SUV',
    vehicleLabel: 'Toyota RAV4',
    registrationNumber: 'CI-0001',
    servicesSnapshot: [defaultSnapshot()],
    subtotalXof: 2500,
    discountXof: 0,
    totalXof: 2500,
    amountPaidXof: 0,
    estimatedDurationMinutes: 20,
    arrivalAtMs: Date.now(),
    createdBy: OWNER_UID,
    createdAt: now(),
    updatedAt: now(),
    ...overrides,
  });
}

export async function seedAssignment(
  env: RulesTestEnvironment,
  id: string,
  overrides: DocData = {},
): Promise<void> {
  await adminWrite(env, ['stations', STATION_ID, 'assignments', id], {
    washOrderId: 'ord-1',
    ticketNumber: 'LAV-2026-0001',
    bayId: 'bay-1',
    bayName: 'Baie bay-1',
    workerIds: ['emp-1'],
    workerNames: ['Koffi emp-1'],
    allocationMode: 'MANUAL',
    status: 'ACTIVE',
    assignedBy: OWNER_UID,
    assignedAtMs: Date.now(),
    createdAt: now(),
    updatedAt: now(),
    ...overrides,
  });
}

/** Quart couvrant un autre jour de semaine : hors poste quel que soit l'horaire. */
export function offShiftSchedule(): DocData {
  return { workDays: [(new Date().getDay() + 1) % 7], startHour: 0, endHour: 24 };
}
