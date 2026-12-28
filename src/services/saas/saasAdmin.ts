import { collection, doc, getDocs, limit, orderBy, query, runTransaction, serverTimestamp, updateDoc } from 'firebase/firestore';
import { db, handleFirestoreError, makeId, OperationType } from '../../lib/firebase';
import { clampStr } from '../../lib/format';
import { SAAS_PLANS } from '../../lib/saasPlans';
import { type BillingCycle, type BillingRequest, type PlanId, type Station } from '../../types/domain';
import { logAuditEvent } from './saasAudit';

function formatInvoiceNumber(seq: number, year = new Date().getFullYear()): string {
  return `INV-${year}-${String(seq).padStart(4, '0')}`;
}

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
