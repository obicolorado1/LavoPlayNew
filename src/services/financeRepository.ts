import {
  doc,
  runTransaction,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import { db, handleFirestoreError, makeId, OperationType } from '../lib/firebase';
import { clampInt, clampStr, formatReceiptNumber } from '../lib/format';
import { paymentStatusAfter, validatePaymentAmount } from '../lib/paymentMath';
import type { CashSession, Payment, PaymentMethod, PaymentStatus } from '../types/domain';

export interface CashSessionBreakdown {
  cashXof: number;
  mobileMoneyXof: number;
  cardXof: number;
  nonCashXof: number;
  totalCollectedXof: number;
  expectedCashXof: number;
  paymentCount: number;
}

/**
 * Computes accurate per-method totals for a CashSession.
 * Uses persisted atomic counters when present, and falls back to summing
 * payments explicitly linked to that session for legacy documents.
 */
export function getCashSessionBreakdown(
  session: CashSession,
  payments: Payment[],
): CashSessionBreakdown {
  const hasPersistedBreakdown =
    typeof session.collectedCashXof === 'number' ||
    typeof session.collectedMobileMoneyXof === 'number' ||
    typeof session.collectedCardXof === 'number';

  let cashXof = 0;
  let mobileMoneyXof = 0;
  let cardXof = 0;
  let paymentCount = session.paymentCount ?? 0;

  if (hasPersistedBreakdown) {
    cashXof = session.collectedCashXof ?? 0;
    mobileMoneyXof = session.collectedMobileMoneyXof ?? 0;
    cardXof = session.collectedCardXof ?? 0;
  } else {
    const linked = payments.filter((p) => p.cashSessionId === session.id);
    for (const p of linked) {
      if (p.paymentMethod === 'CASH') cashXof += p.amountXof;
      else if (p.paymentMethod === 'MOBILE_MONEY') mobileMoneyXof += p.amountXof;
      else if (p.paymentMethod === 'CARD') cardXof += p.amountXof;
    }
    if (linked.length > paymentCount) paymentCount = linked.length;
  }

  const nonCashXof = mobileMoneyXof + cardXof;
  const totalCollectedXof = hasPersistedBreakdown
    ? Math.max(session.totalCollectedXof ?? 0, cashXof + nonCashXof)
    : Math.max(session.totalCollectedXof ?? 0, cashXof + nonCashXof);
  const expectedCashXof = session.openingAmountXof + cashXof;

  return {
    cashXof,
    mobileMoneyXof,
    cardXof,
    nonCashXof,
    totalCollectedXof,
    expectedCashXof,
    paymentCount,
  };
}

export async function openCashSession(
  stationId: string,
  openingAmountXof: number,
  userId: string,
  userName: string,
): Promise<string> {
  const id = makeId('cs');
  const safeOpening = clampInt(openingAmountXof, 0, 100000000);
  try {
    await setDoc(doc(db, 'stations', stationId, 'cashSessions', id), {
      status: 'OPEN',
      openingAmountXof: safeOpening,
      totalCollectedXof: 0,
      collectedCashXof: 0,
      collectedMobileMoneyXof: 0,
      collectedCardXof: 0,
      expectedCashXof: safeOpening,
      paymentCount: 0,
      openedBy: userId,
      openedByName: clampStr(userName, 100),
      openedAtMs: Date.now(),
      notes: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `stations/${stationId}/cashSessions/${id}`);
  }
}

export interface LegacyMethodBreakdown {
  cashXof: number;
  mobileMoneyXof: number;
  cardXof: number;
}

export async function closeCashSession(
  stationId: string,
  sessionId: string,
  closingAmountXof: number,
  notes: string,
  closedByName?: string,
  fallbackBreakdown?: LegacyMethodBreakdown,
): Promise<{ expectedCashXof: number; varianceXof: number }> {
  const sessionRef = doc(db, 'stations', stationId, 'cashSessions', sessionId);
  const safeClosing = clampInt(closingAmountXof, 0, 100000000);

  try {
    return await runTransaction(db, async (tx) => {
      const snap = await tx.get(sessionRef);
      if (!snap.exists()) throw new Error('Session de caisse introuvable.');
      const d = snap.data();
      if (d.status !== 'OPEN') throw new Error('Cette session de caisse est déjà clôturée.');

      const opening = Number(d.openingAmountXof ?? 0);
      const hasPersisted =
        typeof d.collectedCashXof === 'number' ||
        typeof d.collectedMobileMoneyXof === 'number' ||
        typeof d.collectedCardXof === 'number';
      const cashCollected = hasPersisted
        ? Number(d.collectedCashXof ?? 0)
        : Math.max(0, Math.round(fallbackBreakdown?.cashXof ?? 0));
      const mobileCollected = hasPersisted
        ? Number(d.collectedMobileMoneyXof ?? 0)
        : Math.max(0, Math.round(fallbackBreakdown?.mobileMoneyXof ?? 0));
      const cardCollected = hasPersisted
        ? Number(d.collectedCardXof ?? 0)
        : Math.max(0, Math.round(fallbackBreakdown?.cardXof ?? 0));
      const expectedCashXof = opening + cashCollected;
      const varianceXof = safeClosing - expectedCashXof;

      tx.update(sessionRef, {
        status: 'CLOSED',
        closingAmountXof: safeClosing,
        collectedCashXof: cashCollected,
        collectedMobileMoneyXof: mobileCollected,
        collectedCardXof: cardCollected,
        expectedCashXof,
        varianceXof,
        closedByName: clampStr(closedByName || 'Caissier', 100),
        closedAtMs: Date.now(),
        notes: clampStr(notes, 300),
        updatedAt: serverTimestamp(),
      });

      return { expectedCashXof, varianceXof };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `stations/${stationId}/cashSessions/${sessionId}`);
  }
}

export interface RecordPaymentInput {
  stationId: string;
  washOrderId: string;
  amountXof: number;
  paymentMethod: PaymentMethod;
  reference?: string;
  cashSessionId?: string;
  legacySessionBreakdown?: LegacyMethodBreakdown;
  userId: string;
  userName: string;
}

export async function recordPaymentAtomic(
  input: RecordPaymentInput,
): Promise<{ receiptNumber: string; paymentId: string }> {
  const stationRef = doc(db, 'stations', input.stationId);
  const orderRef = doc(db, 'stations', input.stationId, 'washOrders', input.washOrderId);
  const paymentId = makeId('pay');
  const paymentRef = doc(db, 'stations', input.stationId, 'payments', paymentId);
  const amount = clampInt(input.amountXof, 1, 10000000);
  const nowMs = Date.now();

  try {
    return await runTransaction(db, async (tx) => {
      const [stationSnap, orderSnap] = await Promise.all([tx.get(stationRef), tx.get(orderRef)]);
      if (!stationSnap.exists()) throw new Error('Station introuvable.');
      if (!orderSnap.exists()) throw new Error('Commande introuvable.');

      const order = orderSnap.data();
      const totalXof = Number(order.totalXof ?? 0);
      const alreadyPaid = Number(order.amountPaidXof ?? 0);
      // Garde-fous caisse (Phase 7) : plafond = reste dû, jamais sur annulée.
      const paymentError = validatePaymentAmount({
        orderStatus: String(order.status ?? ''),
        totalXof,
        amountPaidXof: alreadyPaid,
        amountXof: amount,
      });
      if (paymentError) throw new Error(paymentError);
      const newPaid = alreadyPaid + amount;
      const receiptSeq = Number(stationSnap.data().nextReceiptSequence ?? 1);
      const receiptNumber = formatReceiptNumber(receiptSeq);

      const paymentStatus: PaymentStatus = paymentStatusAfter(totalXof, alreadyPaid, amount);

      let sessionSnap = null;
      if (input.cashSessionId) {
        sessionSnap = await tx.get(
          doc(db, 'stations', input.stationId, 'cashSessions', input.cashSessionId),
        );
      }

      tx.update(stationRef, {
        nextReceiptSequence: receiptSeq + 1,
        updatedAt: serverTimestamp(),
      });

      tx.update(orderRef, {
        amountPaidXof: newPaid,
        paymentStatus,
        updatedAt: serverTimestamp(),
      });

      tx.set(paymentRef, {
        washOrderId: input.washOrderId,
        ticketNumber: order.ticketNumber,
        receiptNumber,
        paymentMethod: input.paymentMethod,
        amountXof: amount,
        status: 'PAID',
        reference: clampStr(input.reference, 100),
        cashSessionId: input.cashSessionId || '',
        receivedBy: input.userId,
        receivedByName: clampStr(input.userName, 100),
        paidAtMs: nowMs,
        createdAt: serverTimestamp(),
      });

      if (sessionSnap?.exists() && sessionSnap.data().status === 'OPEN') {
        const sd = sessionSnap.data();
        const opening = Number(sd.openingAmountXof ?? 0);
        const hasPersisted =
          typeof sd.collectedCashXof === 'number' ||
          typeof sd.collectedMobileMoneyXof === 'number' ||
          typeof sd.collectedCardXof === 'number';
        const baseCash = hasPersisted
          ? Number(sd.collectedCashXof ?? 0)
          : Math.max(0, Math.round(input.legacySessionBreakdown?.cashXof ?? 0));
        const baseMobile = hasPersisted
          ? Number(sd.collectedMobileMoneyXof ?? 0)
          : Math.max(0, Math.round(input.legacySessionBreakdown?.mobileMoneyXof ?? 0));
        const baseCard = hasPersisted
          ? Number(sd.collectedCardXof ?? 0)
          : Math.max(0, Math.round(input.legacySessionBreakdown?.cardXof ?? 0));

        const nextCash = baseCash + (input.paymentMethod === 'CASH' ? amount : 0);
        const nextMobile =
          baseMobile + (input.paymentMethod === 'MOBILE_MONEY' ? amount : 0);
        const nextCard = baseCard + (input.paymentMethod === 'CARD' ? amount : 0);

        tx.update(sessionSnap.ref, {
          totalCollectedXof: Number(sd.totalCollectedXof ?? 0) + amount,
          collectedCashXof: nextCash,
          collectedMobileMoneyXof: nextMobile,
          collectedCardXof: nextCard,
          expectedCashXof: opening + nextCash,
          paymentCount: Number(sd.paymentCount ?? 0) + 1,
          updatedAt: serverTimestamp(),
        });
      }

      tx.set(
        doc(db, 'stations', input.stationId, 'washOrders', input.washOrderId, 'events', makeId('evt')),
        {
          eventType: 'PAYMENT_RECORDED',
          previousStatus: order.status,
          newStatus: order.status,
          description: `Paiement ${receiptNumber} : ${amount.toLocaleString('fr-FR')} FCFA (${input.paymentMethod})`,
          performedBy: input.userId,
          performedByName: clampStr(input.userName, 100),
          createdAt: serverTimestamp(),
        },
      );

      return { receiptNumber, paymentId };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `stations/${input.stationId}/payments`);
  }
}
