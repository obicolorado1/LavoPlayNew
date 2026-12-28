import { useMemo, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useStationData } from '../../context/StationDataContext';
import {
  closeCashSession,
  getCashSessionBreakdown,
  openCashSession,
  recordPaymentAtomic,
} from '../../services/financeRepository';
import { PAYMENT_METHOD_LABEL } from '../../services/washWorkflowService';
import type { Payment, PaymentMethod, WashOrder } from '../../types/domain';
import { CashSessionCard } from './CashSessionCard';
import { ClosedSessionsHistory } from './ClosedSessionsHistory';
import { CollectPaymentModal } from './CollectPaymentModal';
import { CloseSessionModal } from './CloseSessionModal';
import { formatVariance } from './cashFormat';
import { MethodBreakdown, type MethodTotal } from './MethodBreakdown';
import { PendingOrdersList } from './PendingOrdersList';
import { ReceiptPreviewModal } from './ReceiptPreviewModal';
import { ReceiptsHistory } from './ReceiptsHistory';

/**
 * Caisse & encaissements : pilote les sessions (ouverture/clôture, écart),
 * les encaissements de dossiers et l'émission de reçus. Les sections
 * d'affichage vivent dans des composants dédiés du même dossier (Phase 8).
 */
export function CashRegisterView({ onToast }: { onToast: (msg: string) => void }) {
  const { user, actorDisplayName, activeStationId } = useAuth();
  const { station, washOrders, payments, cashSessions, activeCashSession } = useStationData();
  const [openingInput, setOpeningInput] = useState(25000);
  const [closingInput, setClosingInput] = useState(0);
  const [closingNotes, setClosingNotes] = useState('');
  const [showCloseModal, setShowCloseModal] = useState(false);
  const [breakdownScope, setBreakdownScope] = useState<'session' | 'today'>('session');

  const [payingOrder, setPayingOrder] = useState<WashOrder | null>(null);
  const [payAmount, setPayAmount] = useState(0);
  const [payMethod, setPayMethod] = useState<PaymentMethod>('CASH');
  const [payRef, setPayRef] = useState('');
  const [receiptPreview, setReceiptPreview] = useState<Payment | null>(null);
  const [busy, setBusy] = useState(false);

  const unpaidOrders = washOrders.filter(
    (o) => o.status !== 'CANCELLED' && o.paymentStatus !== 'PAID',
  );

  const activeBreakdown = useMemo(
    () => (activeCashSession ? getCashSessionBreakdown(activeCashSession, payments) : null),
    [activeCashSession, payments],
  );

  const todayPayments = useMemo(() => {
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    const startMs = startOfToday.getTime();
    return payments.filter((p) => p.paidAtMs >= startMs);
  }, [payments]);

  const effectiveScope: 'session' | 'today' = activeCashSession ? breakdownScope : 'today';

  const handleOpenSession = async () => {
    if (!activeStationId || !user) return;
    setBusy(true);
    try {
      await openCashSession(activeStationId, openingInput, user.uid, actorDisplayName);
      setBreakdownScope('session');
      onToast('Session de caisse ouverte.');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Impossible d’ouvrir la session.');
    } finally {
      setBusy(false);
    }
  };

  const handleCloseSession = async () => {
    if (!activeStationId || !activeCashSession || !activeBreakdown) return;
    setBusy(true);
    try {
      const { varianceXof } = await closeCashSession(
        activeStationId,
        activeCashSession.id,
        closingInput,
        closingNotes,
        actorDisplayName,
        {
          cashXof: activeBreakdown.cashXof,
          mobileMoneyXof: activeBreakdown.mobileMoneyXof,
          cardXof: activeBreakdown.cardXof,
        },
      );
      onToast(`Session clôturée · Écart : ${formatVariance(varianceXof)}`);
      setShowCloseModal(false);
      setClosingNotes('');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Impossible de clôturer la session.');
    } finally {
      setBusy(false);
    }
  };

  const handleCollect = async () => {
    if (!activeStationId || !user || !payingOrder || payAmount <= 0) return;
    setBusy(true);
    try {
      const res = await recordPaymentAtomic({
        stationId: activeStationId,
        washOrderId: payingOrder.id,
        amountXof: payAmount,
        paymentMethod: payMethod,
        reference: payRef,
        cashSessionId: activeCashSession?.id,
        legacySessionBreakdown: activeBreakdown
          ? {
              cashXof: activeBreakdown.cashXof,
              mobileMoneyXof: activeBreakdown.mobileMoneyXof,
              cardXof: activeBreakdown.cardXof,
            }
          : undefined,
        userId: user.uid,
        userName: actorDisplayName,
      });
      onToast(`Reçu ${res.receiptNumber} émis.`);
      setPayingOrder(null);
      setPayRef('');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Impossible d’enregistrer le paiement.');
    } finally {
      setBusy(false);
    }
  };

  const totalUnpaidXof = unpaidOrders.reduce(
    (sum, o) => sum + Math.max(0, o.totalXof - o.amountPaidXof),
    0,
  );

  const methodTotals: MethodTotal[] = (['CASH', 'MOBILE_MONEY', 'CARD'] as PaymentMethod[]).map(
    (method) => {
      let amount = 0;
      if (effectiveScope === 'session' && activeBreakdown) {
        if (method === 'CASH') amount = activeBreakdown.cashXof;
        else if (method === 'MOBILE_MONEY') amount = activeBreakdown.mobileMoneyXof;
        else amount = activeBreakdown.cardXof;
      } else {
        amount = todayPayments
          .filter((p) => p.paymentMethod === method)
          .reduce((sum, p) => sum + p.amountXof, 0);
      }
      return {
        method,
        label: PAYMENT_METHOD_LABEL[method],
        isPhysicalCash: method === 'CASH',
        amount,
      };
    },
  );

  const breakdownTotalXof = methodTotals.reduce((sum, m) => sum + m.amount, 0);
  const breakdownCashXof = methodTotals.find((m) => m.method === 'CASH')?.amount ?? 0;
  const breakdownNonCashXof = breakdownTotalXof - breakdownCashXof;

  const liveVarianceXof = activeBreakdown ? closingInput - activeBreakdown.expectedCashXof : 0;

  const closedSessions = cashSessions.filter((s) => s.status === 'CLOSED');

  return (
    <div className="space-y-5">
      <div>
        <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
          Caisse &amp; encaissements
        </h2>
        <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
          Monnaie : FCFA (XOF) · Espèces physiques séparées des paiements Mobile Money et Carte
        </p>
      </div>

      <CashSessionCard
        session={activeCashSession}
        breakdown={activeBreakdown}
        totalUnpaidXof={totalUnpaidXof}
        unpaidCount={unpaidOrders.length}
        openingInput={openingInput}
        onOpeningChange={setOpeningInput}
        busy={busy}
        onOpen={() => void handleOpenSession()}
        onRequestClose={() => {
          if (activeBreakdown) setClosingInput(activeBreakdown.expectedCashXof);
          setClosingNotes('');
          setShowCloseModal(true);
        }}
      />

      <div className="grid lg:grid-cols-12 gap-5">
        <PendingOrdersList
          orders={unpaidOrders}
          onSelect={(order, due) => {
            setPayingOrder(order);
            setPayAmount(due);
          }}
        />

        <ReceiptsHistory payments={payments} onPreview={setReceiptPreview} />
      </div>

      <div className="grid lg:grid-cols-12 gap-5">
        <MethodBreakdown
          hasActiveSession={!!activeCashSession}
          effectiveScope={effectiveScope}
          onScopeChange={setBreakdownScope}
          todayCount={todayPayments.length}
          methodTotals={methodTotals}
          breakdownNonCashXof={breakdownNonCashXof}
          breakdownTotalXof={breakdownTotalXof}
        />

        <ClosedSessionsHistory sessions={closedSessions} payments={payments} />
      </div>

      <CollectPaymentModal
        order={payingOrder}
        amount={payAmount}
        onAmountChange={setPayAmount}
        method={payMethod}
        onMethodChange={setPayMethod}
        reference={payRef}
        onReferenceChange={setPayRef}
        busy={busy}
        onClose={() => setPayingOrder(null)}
        onCollect={() => void handleCollect()}
      />

      <CloseSessionModal
        open={showCloseModal}
        onClose={() => setShowCloseModal(false)}
        session={activeCashSession}
        breakdown={activeBreakdown}
        closingInput={closingInput}
        onClosingChange={setClosingInput}
        closingNotes={closingNotes}
        onNotesChange={setClosingNotes}
        liveVarianceXof={liveVarianceXof}
        busy={busy}
        onConfirm={() => void handleCloseSession()}
      />

      <ReceiptPreviewModal
        payment={receiptPreview}
        stationName={station?.name}
        stationPlace={station?.commune || station?.city}
        stationPhone={station?.phone}
        receiptFooter={station?.receiptFooter}
        onClose={() => setReceiptPreview(null)}
      />
    </div>
  );
}
