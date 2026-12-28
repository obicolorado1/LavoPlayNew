import type { User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, makeId, OperationType } from '../lib/firebase';
import { clampStr } from '../lib/format';
import { getPlanPriceXof, SAAS_PLANS } from '../lib/saasPlans';
import type {
  AuditLogEntry,
  BillingCycle,
  BillingRequest,
  PlanId,
  Station,
  StationInvitation,
  StationMember,
  UserRole,
} from '../types/domain';

function makeInviteCode(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const rand = (len: number) =>
    Array.from(crypto.getRandomValues(new Uint8Array(len)))
      .map((b) => alphabet[b % alphabet.length])
      .join('');
  return `INV-${rand(4)}-${rand(4)}`;
}

function formatInvoiceNumber(seq: number, year = new Date().getFullYear()): string {
  return `INV-${year}-${String(seq).padStart(4, '0')}`;
}

export async function fetchUserStations(stationIds: string[]): Promise<Station[]> {
  const unique = [...new Set(stationIds.filter(Boolean))].slice(0, 10);
  if (unique.length === 0) return [];
  const results = await Promise.all(
    unique.map(async (id) => {
      try {
        const snap = await getDoc(doc(db, 'stations', id));
        if (!snap.exists()) return null;
        return { id: snap.id, ...(snap.data() as Omit<Station, 'id'>) };
      } catch {
        return null;
      }
    }),
  );
  return results.filter((s): s is Station => s !== null);
}

export async function setActiveStationRemote(uid: string, stationId: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'users', uid), {
      activeStationId: stationId,
      updatedAt: serverTimestamp(),
    });
  } catch {
    // Non-blocking while offline
  }
}

export async function logAuditEvent(params: {
  stationId: string;
  actorId: string;
  actorName: string;
  category: AuditLogEntry['category'];
  action: string;
  summary: string;
}): Promise<void> {
  try {
    const id = makeId('aud');
    await setDoc(doc(db, 'stations', params.stationId, 'auditLogs', id), {
      action: clampStr(params.action, 60),
      category: params.category,
      summary: clampStr(params.summary, 320),
      actorId: params.actorId,
      actorName: clampStr(params.actorName, 100),
      createdAtMs: Date.now(),
      createdAt: serverTimestamp(),
    });
  } catch {
    // Audit logging should never crash user-facing operations
  }
}

export async function createInvitation(params: {
  stationId: string;
  stationName: string;
  email: string;
  role: Exclude<UserRole, 'OWNER'>;
  invitedBy: string;
  invitedByName: string;
  expiresInDays?: number;
}): Promise<StationInvitation> {
  const code = makeInviteCode();
  const nowMs = Date.now();
  const expiresAtMs = nowMs + (params.expiresInDays ?? 7) * 24 * 60 * 60 * 1000;
  const email = clampStr(params.email.trim().toLowerCase(), 200);

  try {
    await setDoc(doc(db, 'invitations', code), {
      code,
      stationId: params.stationId,
      stationName: clampStr(params.stationName, 120),
      email,
      role: params.role,
      status: 'PENDING',
      invitedBy: params.invitedBy,
      invitedByName: clampStr(params.invitedByName, 100),
      expiresAtMs,
      acceptedBy: '',
      createdAtMs: nowMs,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    await logAuditEvent({
      stationId: params.stationId,
      actorId: params.invitedBy,
      actorName: params.invitedByName,
      category: 'TEAM',
      action: 'INVITATION_CREATED',
      summary: `Invitation ${code} créée (${params.role}${email ? ` · ${email}` : ' · lien ouvert'})`,
    });

    return {
      id: code,
      code,
      stationId: params.stationId,
      stationName: params.stationName,
      email,
      role: params.role,
      status: 'PENDING',
      invitedBy: params.invitedBy,
      invitedByName: params.invitedByName,
      expiresAtMs,
      createdAtMs: nowMs,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `invitations/${code}`);
  }
}

export async function lookupInvitation(rawCode: string): Promise<StationInvitation | null> {
  const code = rawCode.trim().toUpperCase();
  if (!code || !/^[A-Z0-9_-]{6,40}$/.test(code)) return null;
  try {
    const snap = await getDoc(doc(db, 'invitations', code));
    if (!snap.exists()) return null;
    return { id: snap.id, ...(snap.data() as Omit<StationInvitation, 'id'>) };
  } catch {
    return null;
  }
}

export async function acceptInvitationAtomic(
  user: User,
  existingStationIds: string[],
  rawCode: string,
): Promise<{ stationId: string; stationName: string }> {
  const code = rawCode.trim().toUpperCase();
  const invRef = doc(db, 'invitations', code);
  const invSnap = await getDoc(invRef);
  if (!invSnap.exists()) {
    throw new Error("Code d'invitation introuvable.");
  }
  const inv = invSnap.data() as StationInvitation;
  if (inv.status !== 'PENDING') {
    throw new Error("Cette invitation a déjà été utilisée ou révoquée.");
  }
  if (inv.expiresAtMs && inv.expiresAtMs < Date.now()) {
    throw new Error("Cette invitation a expiré.");
  }
  const userEmail = (user.email || '').toLowerCase();
  if (inv.email && inv.email !== userEmail) {
    throw new Error(`Cette invitation est réservée à ${inv.email}.`);
  }

  const displayName = clampStr(user.displayName || userEmail.split('@')[0] || 'Collaborateur', 100);
  const nextIds = [...new Set([...existingStationIds, inv.stationId])].slice(0, 10);

  try {
    const batch = writeBatch(db);
    batch.update(invRef, {
      status: 'ACCEPTED',
      acceptedBy: user.uid,
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'stations', inv.stationId, 'members', user.uid), {
      userId: user.uid,
      displayName,
      email: clampStr(userEmail, 200),
      role: inv.role,
      status: 'ACTIVE',
      inviteCode: code,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'users', user.uid), {
      activeStationId: inv.stationId,
      stationIds: nextIds,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();

    await logAuditEvent({
      stationId: inv.stationId,
      actorId: user.uid,
      actorName: displayName,
      category: 'TEAM',
      action: 'INVITATION_ACCEPTED',
      summary: `${displayName} a rejoint la station (${inv.role}) via ${code}`,
    });

    return { stationId: inv.stationId, stationName: inv.stationName };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `invitations/${code}`);
  }
}

export async function revokeInvitation(
  stationId: string,
  code: string,
  actorId: string,
  actorName: string,
): Promise<void> {
  try {
    await updateDoc(doc(db, 'invitations', code), {
      status: 'REVOKED',
      updatedAt: serverTimestamp(),
    });
    await logAuditEvent({
      stationId,
      actorId,
      actorName,
      category: 'TEAM',
      action: 'INVITATION_REVOKED',
      summary: `Invitation ${code} révoquée`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `invitations/${code}`);
  }
}

export async function listStationInvitations(stationId: string): Promise<StationInvitation[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'invitations'), where('stationId', '==', stationId), limit(40)),
    );
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<StationInvitation, 'id'>) }))
      .sort((a, b) => (b.createdAtMs ?? 0) - (a.createdAtMs ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'invitations');
  }
}

export async function updateMemberRoleStatus(params: {
  stationId: string;
  member: StationMember;
  role: UserRole;
  status: 'ACTIVE' | 'INACTIVE';
  actorId: string;
  actorName: string;
}): Promise<void> {
  try {
    await updateDoc(doc(db, 'stations', params.stationId, 'members', params.member.id), {
      role: params.role,
      status: params.status,
      updatedAt: serverTimestamp(),
    });
    await logAuditEvent({
      stationId: params.stationId,
      actorId: params.actorId,
      actorName: params.actorName,
      category: 'SECURITY',
      action: 'MEMBER_UPDATED',
      summary: `${params.member.displayName} → ${params.role} (${params.status})`,
    });
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.UPDATE,
      `stations/${params.stationId}/members/${params.member.id}`,
    );
  }
}

export async function createBillingRequest(params: {
  stationId: string;
  stationName: string;
  userId: string;
  userName: string;
  userEmail: string;
  targetPlanId: Exclude<PlanId, 'FREE_TRIAL'>;
  billingCycle: BillingCycle;
  paymentChannel: BillingRequest['paymentChannel'];
  paymentReference: string;
  contactPhone: string;
}): Promise<string> {
  const id = makeId('breq');
  const amountXof = getPlanPriceXof(params.targetPlanId, params.billingCycle);
  const nowMs = Date.now();
  try {
    await setDoc(doc(db, 'billingRequests', id), {
      stationId: params.stationId,
      stationName: clampStr(params.stationName, 120),
      requestedBy: params.userId,
      requestedByName: clampStr(params.userName, 100),
      requestedByEmail: clampStr(params.userEmail, 200),
      targetPlanId: params.targetPlanId,
      billingCycle: params.billingCycle,
      amountXof,
      paymentChannel: params.paymentChannel,
      paymentReference: clampStr(params.paymentReference, 120),
      contactPhone: clampStr(params.contactPhone, 40),
      status: 'PENDING',
      adminNote: '',
      reviewedBy: '',
      reviewedAtMs: 0,
      createdAtMs: nowMs,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await logAuditEvent({
      stationId: params.stationId,
      actorId: params.userId,
      actorName: params.userName,
      category: 'BILLING',
      action: 'PLAN_REQUEST_CREATED',
      summary: `Demande ${params.targetPlanId} (${params.billingCycle}) — ${amountXof} FCFA via ${params.paymentChannel}`,
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `billingRequests/${id}`);
  }
}

export async function listMyBillingRequests(userId: string): Promise<BillingRequest[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'billingRequests'), where('requestedBy', '==', userId), limit(30)),
    );
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<BillingRequest, 'id'>) }))
      .sort((a, b) => b.createdAtMs - a.createdAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'billingRequests');
  }
}

// ===== PLATFORM SUPER-ADMIN =====

export async function listAllStationsAdmin(): Promise<Station[]> {
  try {
    const snap = await getDocs(query(collection(db, 'stations'), limit(100)));
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<Station, 'id'>) }))
      .sort((a, b) => (b.createdAtMs ?? 0) - (a.createdAtMs ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'stations');
  }
}

export async function listAllBillingRequestsAdmin(): Promise<BillingRequest[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'billingRequests'), orderBy('createdAtMs', 'desc'), limit(60)),
    );
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<BillingRequest, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'billingRequests');
  }
}

export async function approveBillingRequestAtomic(params: {
  request: BillingRequest;
  adminUid: string;
  adminName: string;
  adminNote?: string;
}): Promise<string> {
  const reqRef = doc(db, 'billingRequests', params.request.id);
  const stationRef = doc(db, 'stations', params.request.stationId);
  const invId = makeId('inv');
  const invRef = doc(db, 'stations', params.request.stationId, 'invoices', invId);
  const nowMs = Date.now();
  const durationDays = params.request.billingCycle === 'YEARLY' ? 365 : 30;
  const periodEndMs = nowMs + durationDays * 24 * 60 * 60 * 1000;
  const plan = SAAS_PLANS[params.request.targetPlanId];

  try {
    const invoiceNumber = await runTransaction(db, async (tx) => {
      const reqSnap = await tx.get(reqRef);
      const stSnap = await tx.get(stationRef);
      if (!reqSnap.exists()) throw new Error('Demande introuvable.');
      if (!stSnap.exists()) throw new Error('Station introuvable.');
      if (reqSnap.data().status !== 'PENDING') throw new Error('Demande déjà traitée.');

      const stData = stSnap.data();
      const nextInvSeq = Number(stData.nextInvoiceSequence ?? 1);
      const invNum = formatInvoiceNumber(nextInvSeq);

      tx.update(reqRef, {
        status: 'APPROVED',
        adminNote: clampStr(params.adminNote || 'Paiement vérifié et activé.', 300),
        reviewedBy: params.adminUid,
        reviewedAtMs: nowMs,
        updatedAt: serverTimestamp(),
      });

      tx.update(stationRef, {
        planId: plan.id,
        subscriptionStatus: 'ACTIVE',
        billingCycle: params.request.billingCycle,
        currentPeriodEndMs: periodEndMs,
        maxBays: plan.maxBays,
        maxEmployees: plan.maxEmployees,
        maxMembers: plan.maxMembers,
        maxOrdersPerMonth: plan.maxOrdersPerMonth,
        nextInvoiceSequence: nextInvSeq + 1,
        suspendedReason: '',
        updatedAt: serverTimestamp(),
      });

      tx.set(invRef, {
        invoiceNumber: invNum,
        stationId: params.request.stationId,
        stationName: params.request.stationName,
        planId: plan.id,
        billingCycle: params.request.billingCycle,
        amountXof: params.request.amountXof,
        paymentChannel: params.request.paymentChannel,
        paymentReference: params.request.paymentReference,
        status: 'PAID',
        issuedAtMs: nowMs,
        periodStartMs: nowMs,
        periodEndMs,
        createdAt: serverTimestamp(),
      });

      return invNum;
    });

    await logAuditEvent({
      stationId: params.request.stationId,
      actorId: params.adminUid,
      actorName: params.adminName,
      category: 'BILLING',
      action: 'PLAN_ACTIVATED',
      summary: `Plan ${plan.name} activé — Facture ${invoiceNumber} (${params.request.amountXof} FCFA)`,
    });

    return invoiceNumber;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `billingRequests/${params.request.id}`);
  }
}

export async function rejectBillingRequest(
  requestId: string,
  adminUid: string,
  adminNote: string,
): Promise<void> {
  try {
    await updateDoc(doc(db, 'billingRequests', requestId), {
      status: 'REJECTED',
      adminNote: clampStr(adminNote || 'Référence de paiement non confirmée.', 300),
      reviewedBy: adminUid,
      reviewedAtMs: Date.now(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `billingRequests/${requestId}`);
  }
}

export async function updateStationPlanAdmin(params: {
  stationId: string;
  planId: PlanId;
  billingCycle: BillingCycle;
  adminUid: string;
  adminName: string;
}): Promise<void> {
  const plan = SAAS_PLANS[params.planId];
  const nowMs = Date.now();
  const days = params.billingCycle === 'YEARLY' ? 365 : 30;
  try {
    await updateDoc(doc(db, 'stations', params.stationId), {
      planId: plan.id,
      subscriptionStatus: plan.id === 'FREE_TRIAL' ? 'TRIALING' : 'ACTIVE',
      billingCycle: params.billingCycle,
      currentPeriodEndMs: nowMs + days * 24 * 60 * 60 * 1000,
      maxBays: plan.maxBays,
      maxEmployees: plan.maxEmployees,
      maxMembers: plan.maxMembers,
      maxOrdersPerMonth: plan.maxOrdersPerMonth,
      suspendedReason: '',
      updatedAt: serverTimestamp(),
    });
    await logAuditEvent({
      stationId: params.stationId,
      actorId: params.adminUid,
      actorName: params.adminName,
      category: 'BILLING',
      action: 'ADMIN_PLAN_CHANGED',
      summary: `Plan modifié par l’admin plateforme → ${plan.name} (${params.billingCycle})`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `stations/${params.stationId}`);
  }
}

export async function toggleStationSuspendAdmin(params: {
  stationId: string;
  suspend: boolean;
  reason?: string;
  adminUid: string;
  adminName: string;
}): Promise<void> {
  try {
    await updateDoc(doc(db, 'stations', params.stationId), {
      subscriptionStatus: params.suspend ? 'SUSPENDED' : 'ACTIVE',
      suspendedReason: params.suspend
        ? clampStr(params.reason || 'Abonnement expiré ou suspendu par la plateforme.', 240)
        : '',
      updatedAt: serverTimestamp(),
    });
    await logAuditEvent({
      stationId: params.stationId,
      actorId: params.adminUid,
      actorName: params.adminName,
      category: 'SECURITY',
      action: params.suspend ? 'STATION_SUSPENDED' : 'STATION_REACTIVATED',
      summary: params.suspend
        ? `Station suspendue : ${params.reason || 'action admin'}`
        : 'Station réactivée par l’administrateur plateforme',
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `stations/${params.stationId}`);
  }
}

export async function extendTrialAdmin(
  station: Station,
  extraDays: number,
  adminUid: string,
  adminName: string,
): Promise<void> {
  const baseMs = Math.max(Date.now(), station.trialEndsAtMs ?? Date.now());
  const nextEnd = baseMs + extraDays * 24 * 60 * 60 * 1000;
  try {
    await updateDoc(doc(db, 'stations', station.id), {
      subscriptionStatus: 'TRIALING',
      trialEndsAtMs: nextEnd,
      currentPeriodEndMs: nextEnd,
      suspendedReason: '',
      updatedAt: serverTimestamp(),
    });
    await logAuditEvent({
      stationId: station.id,
      actorId: adminUid,
      actorName: adminName,
      category: 'BILLING',
      action: 'TRIAL_EXTENDED',
      summary: `Essai prolongé de +${extraDays} jours`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `stations/${station.id}`);
  }
}
