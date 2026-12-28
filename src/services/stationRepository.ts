import type { User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, makeId, OperationType } from '../lib/firebase';
import { clampInt, clampStr, getDayKey } from '../lib/format';
import {
  getPeriodKey,
  getStationCreationAllowance,
  SAAS_PLANS,
} from '../lib/saasPlans';
import type { Station, UserProfile } from '../types/domain';

export async function syncUserProfile(user: User): Promise<UserProfile> {
  const userRef = doc(db, 'users', user.uid);
  const privRef = doc(db, 'users', user.uid, 'private', 'info');

  try {
    const snap = await getDoc(userRef);
    const displayName = clampStr(user.displayName || user.email?.split('@')[0] || 'Utilisateur', 100);
    const photoUrl = user.photoURL ? clampStr(user.photoURL, 500) : '';

    let profile: UserProfile;
    if (!snap.exists()) {
      await setDoc(userRef, {
        displayName,
        photoUrl,
        activeStationId: '',
        stationIds: [],
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      profile = { uid: user.uid, displayName, photoUrl, activeStationId: '', stationIds: [] };
    } else {
      const data = snap.data();
      profile = {
        uid: user.uid,
        displayName: (data.displayName as string) || displayName,
        photoUrl: (data.photoUrl as string) || photoUrl,
        activeStationId: (data.activeStationId as string) || '',
        stationIds: Array.isArray(data.stationIds) ? (data.stationIds as string[]) : [],
      };
    }

    if (user.email) {
      await setDoc(privRef, {
        email: clampStr(user.email, 200),
        updatedAt: serverTimestamp(),
      });
    }

    return profile;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${user.uid}`);
  }
}

export interface CreateStationInput {
  name: string;
  city: string;
  commune: string;
  address: string;
  phone: string;
  openingHours: string;
  queueAlertMinutes: number;
}

class StationLimitError extends Error {}

export async function createStationWithOwner(
  user: User,
  existingStationIds: string[],
  input: CreateStationInput,
): Promise<string> {
  const stationId = makeId('st');
  const displayName = clampStr(user.displayName || user.email?.split('@')[0] || 'Propriétaire', 100);
  const nextIds = [...new Set([...existingStationIds, stationId])].slice(0, 10);

  try {
    const ownedSnap = await getDocs(
      query(collection(db, 'stations'), where('ownerId', '==', user.uid)),
    );
    const ownedStations = ownedSnap.docs.map(
      (d) => ({ id: d.id, ...(d.data() as Omit<Station, 'id'>) }),
    );
    const allowance = getStationCreationAllowance(ownedStations);
    if (!allowance.allowed) {
      throw new StationLimitError(allowance.reason);
    }

    const batch = writeBatch(db);
    const nowMs = Date.now();
    const trial = SAAS_PLANS.FREE_TRIAL;
    const trialDaysMs = 14 * 24 * 60 * 60 * 1000;

    batch.set(doc(db, 'stations', stationId), {
      name: clampStr(input.name, 120),
      city: clampStr(input.city, 80),
      commune: clampStr(input.commune, 80),
      address: clampStr(input.address, 240),
      phone: clampStr(input.phone, 40),
      currency: 'XOF',
      timezone: 'Africa/Abidjan',
      openingHours: clampStr(input.openingHours || '07h30 - 20h00', 120),
      receiptFooter: 'Merci pour votre confiance — À bientôt !',
      queueAlertMinutes: clampInt(input.queueAlertMinutes, 5, 180),
      allocationMode: 'ASSISTED',
      nextQueueSequence: 1,
      nextTicketSequence: 1,
      nextReceiptSequence: 1,
      nextInvoiceSequence: 1,
      ownerId: user.uid,
      demoSeeded: false,
      planId: 'FREE_TRIAL',
      subscriptionStatus: 'TRIALING',
      billingCycle: 'MONTHLY',
      trialEndsAtMs: nowMs + trialDaysMs,
      currentPeriodEndMs: nowMs + trialDaysMs,
      maxBays: trial.maxBays,
      maxEmployees: trial.maxEmployees,
      maxMembers: trial.maxMembers,
      maxOrdersPerMonth: trial.maxOrdersPerMonth,
      monthlyOrderCount: 0,
      currentPeriodKey: getPeriodKey(nowMs),
      suspendedReason: '',
      createdAtMs: nowMs,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    batch.set(doc(db, 'stations', stationId, 'members', user.uid), {
      userId: user.uid,
      displayName,
      email: clampStr((user.email || '').toLowerCase(), 200),
      role: 'OWNER',
      status: 'ACTIVE',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    batch.update(doc(db, 'users', user.uid), {
      activeStationId: stationId,
      stationIds: nextIds,
      updatedAt: serverTimestamp(),
    });

    await batch.commit();
    return stationId;
  } catch (error) {
    if (error instanceof StationLimitError) throw error;
    handleFirestoreError(error, OperationType.CREATE, `stations/${stationId}`);
  }
}

export async function updateStationSettings(
  stationId: string,
  patch: Partial<
    Pick<
      Station,
      | 'name'
      | 'city'
      | 'commune'
      | 'address'
      | 'phone'
      | 'openingHours'
      | 'receiptFooter'
      | 'logoUrl'
      | 'queueAlertMinutes'
      | 'allocationMode'
    >
  >,
): Promise<void> {
  const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
  if (patch.name !== undefined) payload.name = clampStr(patch.name, 120);
  if (patch.city !== undefined) payload.city = clampStr(patch.city, 80);
  if (patch.commune !== undefined) payload.commune = clampStr(patch.commune, 80);
  if (patch.address !== undefined) payload.address = clampStr(patch.address, 240);
  if (patch.phone !== undefined) payload.phone = clampStr(patch.phone, 40);
  if (patch.openingHours !== undefined) payload.openingHours = clampStr(patch.openingHours, 120);
  if (patch.receiptFooter !== undefined) payload.receiptFooter = clampStr(patch.receiptFooter, 200);
  if (patch.logoUrl !== undefined) {
    const v = clampStr(patch.logoUrl, 500);
    // N'accepter que des URLs http(s) ou des chemins locaux (jamais de data: en base).
    payload.logoUrl =
      v.startsWith('https://') || v.startsWith('http://') || v.startsWith('/') ? v : '';
  }
  if (patch.queueAlertMinutes !== undefined) {
    payload.queueAlertMinutes = clampInt(patch.queueAlertMinutes, 5, 180);
  }
  if (patch.allocationMode !== undefined) payload.allocationMode = patch.allocationMode;

  try {
    await updateDoc(doc(db, 'stations', stationId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `stations/${stationId}`);
  }
}

/**
 * Guarded, user-triggered initial preset for Côte d'Ivoire car wash station.
 * Creates vehicle categories, service categories, priced services, packages,
 * bays, and skilled washers strictly once per station.
 */
export async function seedStationPreset(stationId: string, alreadySeeded: boolean): Promise<void> {
  if (alreadySeeded) return;
  try {
    const batch = writeBatch(db);

    const vehCats = [
      { id: 'vc-moto', name: 'Moto', sizeClass: 'XS', sortOrder: 1 },
      { id: 'vc-berline', name: 'Berline', sizeClass: 'M', sortOrder: 2 },
      { id: 'vc-suv', name: 'SUV / 4x4', sizeClass: 'L', sortOrder: 3 },
      { id: 'vc-pickup', name: 'Pick-up', sizeClass: 'XL', sortOrder: 4 },
      { id: 'vc-minibus', name: 'Minibus / Utilitaire', sizeClass: 'XL', sortOrder: 5 },
    ];
    for (const c of vehCats) {
      batch.set(doc(db, 'stations', stationId, 'vehicleCategories', c.id), {
        name: c.name,
        description: '',
        sizeClass: c.sizeClass,
        sortOrder: c.sortOrder,
        isActive: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    const srvCats = [
      { id: 'sc-ext', name: 'Lavage extérieur', color: '#38BDF8', sortOrder: 1 },
      { id: 'sc-int', name: 'Lavage intérieur', color: '#34D399', sortOrder: 2 },
      { id: 'sc-comp', name: 'Lavage complet', color: '#818CF8', sortOrder: 3 },
      { id: 'sc-detail', name: 'Detailing & Soin', color: '#F59E0B', sortOrder: 4 },
    ];
    for (const c of srvCats) {
      batch.set(doc(db, 'stations', stationId, 'serviceCategories', c.id), {
        name: c.name,
        description: '',
        color: c.color,
        sortOrder: c.sortOrder,
        isActive: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    const services = [
      {
        id: 'srv-ext-simple',
        categoryId: 'sc-ext',
        name: 'Lavage extérieur express',
        description: 'Prélavage mousse, haute pression, jantes et séchage microfibre.',
        estimatedDurationMinutes: 20,
        requiredTeamSizeMin: 1,
        requiredTeamSizeMax: 2,
        basePriceXof: 2000,
        pricesByCategory: {
          'vc-moto': 1000,
          'vc-berline': 2000,
          'vc-suv': 2500,
          'vc-pickup': 3000,
          'vc-minibus': 4000,
        },
        options: [
          { id: 'opt-cire', name: 'Finition cire brillante', additionalPriceXof: 1000, additionalDurationMinutes: 10 },
        ],
      },
      {
        id: 'srv-int-aspi',
        categoryId: 'sc-int',
        name: 'Nettoyage intérieur & tapis',
        description: 'Aspiration complète, dépoussiérage tableau de bord, vitres et tapis.',
        estimatedDurationMinutes: 25,
        requiredTeamSizeMin: 1,
        requiredTeamSizeMax: 2,
        basePriceXof: 2500,
        pricesByCategory: {
          'vc-berline': 2500,
          'vc-suv': 3000,
          'vc-pickup': 3500,
          'vc-minibus': 4500,
        },
        options: [
          { id: 'opt-deso', name: 'Désodorisation habitacle', additionalPriceXof: 1000, additionalDurationMinutes: 5 },
        ],
      },
      {
        id: 'srv-complet',
        categoryId: 'sc-comp',
        name: 'Lavage complet',
        description: 'Extérieur haute pression + intérieur complet + brillance pneus.',
        estimatedDurationMinutes: 40,
        requiredTeamSizeMin: 1,
        requiredTeamSizeMax: 2,
        basePriceXof: 4000,
        pricesByCategory: {
          'vc-berline': 4000,
          'vc-suv': 5000,
          'vc-pickup': 6000,
          'vc-minibus': 7500,
        },
        options: [
          { id: 'opt-moteur', name: 'Lavage moteur', additionalPriceXof: 2500, additionalDurationMinutes: 15 },
          { id: 'opt-deso2', name: 'Désodorisation', additionalPriceXof: 1000, additionalDurationMinutes: 5 },
        ],
      },
      {
        id: 'srv-sieges',
        categoryId: 'sc-detail',
        name: 'Shampoing sièges & moquettes',
        description: 'Injection-extraction en profondeur des sièges tissu ou soin cuir.',
        estimatedDurationMinutes: 60,
        requiredTeamSizeMin: 2,
        requiredTeamSizeMax: 3,
        basePriceXof: 12000,
        pricesByCategory: {
          'vc-berline': 12000,
          'vc-suv': 15000,
          'vc-pickup': 16000,
          'vc-minibus': 20000,
        },
        options: [],
      },
      {
        id: 'srv-moteur',
        categoryId: 'sc-detail',
        name: 'Dégraissage moteur',
        description: 'Protection des connectiques, dégraissage vapeur et dressing plastiques.',
        estimatedDurationMinutes: 30,
        requiredTeamSizeMin: 1,
        requiredTeamSizeMax: 1,
        basePriceXof: 4000,
        pricesByCategory: {
          'vc-berline': 4000,
          'vc-suv': 5000,
          'vc-pickup': 5500,
        },
        options: [],
      },
    ];

    for (const s of services) {
      batch.set(doc(db, 'stations', stationId, 'services', s.id), {
        categoryId: s.categoryId,
        name: s.name,
        description: s.description,
        estimatedDurationMinutes: s.estimatedDurationMinutes,
        requiredTeamSizeMin: s.requiredTeamSizeMin,
        requiredTeamSizeMax: s.requiredTeamSizeMax,
        basePriceXof: s.basePriceXof,
        pricesByCategory: s.pricesByCategory,
        compatibleVehicleCategoryIds: [],
        options: s.options,
        isActive: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    batch.set(doc(db, 'stations', stationId, 'packages', 'pkg-confort'), {
      name: 'Pack Confort Abidjan',
      description: 'Lavage complet + dégraissage moteur à tarif préférentiel.',
      priceXof: 7000,
      serviceIds: ['srv-complet', 'srv-moteur'],
      isActive: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    const bays = [
      {
        id: 'bay-01',
        name: 'Baie 01 — Express',
        code: 'B01',
        vehicleSizeLimit: 'L',
        compatibleServiceCategoryIds: ['sc-ext', 'sc-comp'],
        equipmentLabel: 'Kärcher HP · Canon à mousse',
      },
      {
        id: 'bay-02',
        name: 'Baie 02 — Complet',
        code: 'B02',
        vehicleSizeLimit: 'XL',
        compatibleServiceCategoryIds: ['sc-ext', 'sc-int', 'sc-comp'],
        equipmentLabel: 'HP · Aspirateur industriel · Soufflette',
      },
      {
        id: 'bay-03',
        name: 'Baie 03 — Intérieur',
        code: 'B03',
        vehicleSizeLimit: 'L',
        compatibleServiceCategoryIds: ['sc-int', 'sc-comp'],
        equipmentLabel: 'Double aspirateur · Vapeur sèche',
      },
      {
        id: 'bay-04',
        name: 'Baie 04 — Detailing',
        code: 'B04',
        vehicleSizeLimit: 'XL',
        compatibleServiceCategoryIds: ['sc-ext', 'sc-int', 'sc-comp', 'sc-detail'],
        equipmentLabel: 'Injecteur-extracteur · Lustreuse · LED',
      },
    ];
    for (const b of bays) {
      batch.set(doc(db, 'stations', stationId, 'bays', b.id), {
        name: b.name,
        code: b.code,
        description: '',
        vehicleSizeLimit: b.vehicleSizeLimit,
        status: 'AVAILABLE',
        isActive: true,
        compatibleServiceCategoryIds: b.compatibleServiceCategoryIds,
        compatibleVehicleCategoryIds: [],
        equipmentLabel: b.equipmentLabel,
        currentWashOrderId: '',
        currentTicketNumber: '',
        currentVehicleLabel: '',
        currentRegistration: '',
        currentWorkerNames: [],
        assignedAtMs: 0,
        startedAtMs: 0,
        estimatedDurationMinutes: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    const employees = [
      {
        id: 'emp-koffi',
        firstName: 'Koffi',
        lastName: 'Konan',
        phone: '+225 07 01 22 34 56',
        skillServiceIds: ['srv-ext-simple', 'srv-complet', 'srv-moteur'],
      },
      {
        id: 'emp-ibrahim',
        firstName: 'Ibrahim',
        lastName: 'Traoré',
        phone: '+225 05 44 12 89 10',
        skillServiceIds: ['srv-int-aspi', 'srv-complet', 'srv-sieges'],
      },
      {
        id: 'emp-yao',
        firstName: 'Yao',
        lastName: 'Kouamé',
        phone: '+225 01 53 77 18 02',
        skillServiceIds: ['srv-ext-simple', 'srv-int-aspi', 'srv-complet'],
      },
      {
        id: 'emp-sekou',
        firstName: 'Sékou',
        lastName: 'Diabaté',
        phone: '+225 07 89 65 43 21',
        skillServiceIds: ['srv-sieges', 'srv-moteur', 'srv-complet', 'srv-int-aspi'],
      },
      {
        id: 'emp-aya',
        firstName: 'Aya',
        lastName: 'Bamba',
        phone: '+225 05 66 23 19 44',
        skillServiceIds: ['srv-ext-simple', 'srv-int-aspi', 'srv-complet'],
      },
    ];
    for (const e of employees) {
      batch.set(doc(db, 'stations', stationId, 'employees', e.id), {
        firstName: e.firstName,
        lastName: e.lastName,
        phone: e.phone,
        status: 'AVAILABLE',
        skillServiceIds: e.skillServiceIds,
        maxConcurrentAssignments: 1,
        currentAssignmentCount: 0,
        completedTodayCount: 0,
        lastCompletedDayKey: getDayKey(),
        isActive: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    batch.update(doc(db, 'stations', stationId), {
      demoSeeded: true,
      updatedAt: serverTimestamp(),
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `stations/${stationId}/preset`);
  }
}
