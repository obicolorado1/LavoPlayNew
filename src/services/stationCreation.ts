import { type User } from 'firebase/auth';
import { collection, doc, getDocs, query, serverTimestamp, updateDoc, where, writeBatch } from 'firebase/firestore';
import { db, handleFirestoreError, makeId, OperationType } from '../lib/firebase';
import { clampInt, clampStr } from '../lib/format';
import { getPeriodKey, getStationCreationAllowance, SAAS_PLANS } from '../lib/saasPlans';
import { type Station } from '../types/domain';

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
