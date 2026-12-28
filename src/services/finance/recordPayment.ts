import { doc, runTransaction, serverTimestamp } from 'firebase/firestore';
import { db, handleFirestoreError, makeId, OperationType } from '../../lib/firebase';
import { clampInt, clampStr, formatReceiptNumber } from '../../lib/format';
import { paymentStatusAfter, validatePaymentAmount } from '../../lib/paymentMath';
import { type PaymentMethod, type PaymentStatus } from '../../types/domain';
import { type LegacyMethodBreakdown } from './cashSessions';

export interface RecordPaymentInput {
  stationId: string;
  washOrderId: string;
  amountXof: number;
  paymentMethod: PaymentMethod;
  reference?: string;
  cashSessionId?: string | undefined;
  legacySessionBreakdown?: LegacyMethodBreakdown | undefined;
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
