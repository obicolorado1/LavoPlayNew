import { collection, doc, getDocs, limit, query, serverTimestamp, setDoc, where } from 'firebase/firestore';
import { db, handleFirestoreError, makeId, OperationType } from '../../lib/firebase';
import { clampStr } from '../../lib/format';
import { getPlanPriceXof } from '../../lib/saasPlans';
import { type BillingCycle, type BillingRequest, type PlanId } from '../../types/domain';
import { logAuditEvent } from './saasAudit';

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
