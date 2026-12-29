import { doc, runTransaction, serverTimestamp, setDoc } from 'firebase/firestore';
import { db, handleFirestoreError, makeId, OperationType } from '../../lib/firebase';
import { clampInt, clampStr } from '../../lib/format';
import { type CashSession, type Payment } from '../../types/domain';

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
