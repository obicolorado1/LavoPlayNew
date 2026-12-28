import { Printer } from 'lucide-react';
import { useMemo, useState } from 'react';
import { ModalSheet } from '../../components/ui/ModalSheet';
import { useAuth } from '../../context/AuthContext';
import { useStationData } from '../../context/StationDataContext';
import { formatDateTime, formatXof } from '../../lib/format';
import {
  closeCashSession,
  getCashSessionBreakdown,
  openCashSession,
  recordPaymentAtomic,
} from '../../services/financeRepository';
import { PAYMENT_METHOD_LABEL, PAYMENT_STATUS_META } from '../../services/washWorkflowService';
import type { Payment, PaymentMethod, WashOrder } from '../../types/domain';

function formatVariance(varianceXof: number): string {
  if (varianceXof === 0) return '0 FCFA (équilibrée)';
  if (varianceXof > 0) return `+${formatXof(varianceXof)} (excédent)`;
  return `-${formatXof(Math.abs(varianceXof))} (manquant)`;
}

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
      await openCashSession(
        activeStationId,
        openingInput,
        user.uid,
        actorDisplayName,
      );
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

  const methodTotals = (['CASH', 'MOBILE_MONEY', 'CARD'] as PaymentMethod[]).map((method) => {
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
  });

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

      {/* Cash Session Status */}
      <div className="p-5 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        {activeCashSession && activeBreakdown ? (
          <>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-6 flex-1">
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">Fond initial</p>
                <p className="mt-1 font-mono tabular-nums text-base font-semibold text-slate-900 dark:text-white">
                  {formatXof(activeCashSession.openingAmountXof)}
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                  Ouvert par {activeCashSession.openedByName}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Espèces attendues (tiroir)
                </p>
                <p className="mt-1 font-mono tabular-nums text-base font-semibold text-sky-600 dark:text-sky-400">
                  {formatXof(activeBreakdown.expectedCashXof)}
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                  Fond + {formatXof(activeBreakdown.cashXof)}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Total encaissé (session)
                </p>
                <p className="mt-1 font-mono tabular-nums text-base font-semibold text-emerald-600 dark:text-emerald-400">
                  {formatXof(activeBreakdown.totalCollectedXof)}
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                  dont {formatXof(activeBreakdown.nonCashXof)} hors tiroir
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">Reste à encaisser</p>
                <p className="mt-1 font-mono tabular-nums text-base font-semibold text-amber-600 dark:text-amber-400">
                  {formatXof(totalUnpaidXof)}
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                  {unpaidOrders.length} dossier(s)
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setClosingInput(activeBreakdown.expectedCashXof);
                setClosingNotes('');
                setShowCloseModal(true);
              }}
              className="min-h-[42px] px-4 rounded-xl border border-rose-500/40 text-rose-600 dark:text-rose-400 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer self-start lg:self-auto"
            >
              Clôturer la caisse
            </button>
          </>
        ) : (
          <>
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                Aucune session de caisse ouverte
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Ouvrez la caisse du jour pour suivre les espèces du tiroir et les encaissements numériques.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min={0}
                step={1000}
                value={openingInput}
                onChange={(e) => setOpeningInput(Number(e.target.value) || 0)}
                className="w-36 min-h-[42px] px-3 rounded-xl bg-slate-50 dark:bg-[#090D14] border border-slate-200 dark:border-slate-700 text-sm font-mono tabular-nums"
              />
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleOpenSession()}
                className="min-h-[42px] px-4 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
              >
                Ouvrir la caisse
              </button>
            </div>
          </>
        )}
      </div>

      <div className="grid lg:grid-cols-12 gap-5">
        {/* Orders pending payment */}
        <section className="lg:col-span-6 p-5 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800">
          <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white pb-3 border-b border-slate-200 dark:border-slate-800">
            Dossiers à encaisser ({unpaidOrders.length})
          </h3>
          <div className="divide-y divide-slate-200/80 dark:divide-slate-800/80">
            {unpaidOrders.map((ord) => {
              const due = Math.max(0, ord.totalXof - ord.amountPaidXof);
              return (
                <div key={ord.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                      {ord.ticketNumber} · {ord.vehicleLabel}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {PAYMENT_STATUS_META[ord.paymentStatus].label} · Total {formatXof(ord.totalXof)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setPayingOrder(ord);
                      setPayAmount(due);
                    }}
                    className="min-h-[38px] px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold font-mono tabular-nums whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {formatXof(due)}
                  </button>
                </div>
              );
            })}
            {unpaidOrders.length === 0 && (
              <p className="py-8 text-sm text-slate-500 text-center">
                Tous les dossiers actifs sont réglés.
              </p>
            )}
          </div>
        </section>

        {/* Payment history & receipts */}
        <section className="lg:col-span-6 p-5 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800">
          <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white pb-3 border-b border-slate-200 dark:border-slate-800">
            Historique des reçus ({payments.length})
          </h3>
          <div className="divide-y divide-slate-200/80 dark:divide-slate-800/80">
            {payments.slice(0, 20).map((pay) => (
              <button
                key={pay.id}
                type="button"
                onClick={() => setReceiptPreview(pay)}
                className="w-full py-3 flex items-center justify-between gap-3 text-left hover:bg-slate-50 dark:hover:bg-slate-800/40 -mx-2 px-2 rounded-lg cursor-pointer"
              >
                <div className="min-w-0">
                  <p className="text-sm font-mono font-medium text-slate-900 dark:text-white">
                    {pay.receiptNumber} · {pay.ticketNumber}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {PAYMENT_METHOD_LABEL[pay.paymentMethod]} · {formatDateTime(pay.paidAtMs)}
                  </p>
                </div>
                <span className="text-sm font-mono tabular-nums font-semibold text-emerald-600 dark:text-emerald-400 shrink-0">
                  {formatXof(pay.amountXof)}
                </span>
              </button>
            ))}
            {payments.length === 0 && (
              <p className="py-8 text-sm text-slate-500 text-center">
                Aucun paiement enregistré pour l’instant.
              </p>
            )}
          </div>
        </section>
      </div>

      {/* Method Breakdown & Closed Sessions History */}
      <div className="grid lg:grid-cols-12 gap-5">
        <section className="lg:col-span-5 p-5 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Répartition par mode
            </h3>
            {activeCashSession ? (
              <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 p-0.5 text-[11px] font-medium">
                <button
                  type="button"
                  onClick={() => setBreakdownScope('session')}
                  className={`px-2 py-1 rounded-md cursor-pointer ${
                    effectiveScope === 'session'
                      ? 'bg-sky-600 text-white'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  Session ouverte
                </button>
                <button
                  type="button"
                  onClick={() => setBreakdownScope('today')}
                  className={`px-2 py-1 rounded-md cursor-pointer ${
                    effectiveScope === 'today'
                      ? 'bg-sky-600 text-white'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  Aujourd’hui
                </button>
              </div>
            ) : (
              <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Aujourd’hui ({todayPayments.length})
              </span>
            )}
          </div>

          <div className="divide-y divide-slate-200/80 dark:divide-slate-800/80 text-sm">
            {methodTotals.map((m) => (
              <div key={m.method} className="py-2.5 flex items-center justify-between gap-2">
                <div>
                  <span className="text-slate-700 dark:text-slate-200">{m.label}</span>
                  <span className="block text-[11px] text-slate-500 dark:text-slate-400">
                    {m.isPhysicalCash ? 'Entre dans le tiroir-caisse' : 'Hors tiroir (numérique / TPE)'}
                  </span>
                </div>
                <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-white shrink-0">
                  {formatXof(m.amount)}
                </span>
              </div>
            ))}
          </div>

          <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-1 text-xs">
            <div className="flex justify-between text-slate-500 dark:text-slate-400">
              <span>Sous-total non-espèces</span>
              <span className="font-mono tabular-nums">{formatXof(breakdownNonCashXof)}</span>
            </div>
            <div className="flex justify-between font-semibold text-slate-900 dark:text-white">
              <span>
                Total {effectiveScope === 'session' ? 'de la session' : 'du jour'}
              </span>
              <span className="font-mono tabular-nums">{formatXof(breakdownTotalXof)}</span>
            </div>
          </div>
        </section>

        <section className="lg:col-span-7 p-5 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 space-y-3">
          <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Sessions clôturées ({closedSessions.length})
          </h3>
          <div className="divide-y divide-slate-200/80 dark:divide-slate-800/80 text-xs">
            {closedSessions.slice(0, 6).map((cs) => {
              const b = getCashSessionBreakdown(cs, payments);
              const expected =
                typeof cs.expectedCashXof === 'number' ? cs.expectedCashXof : b.expectedCashXof;
              const variance =
                typeof cs.varianceXof === 'number'
                  ? cs.varianceXof
                  : typeof cs.closingAmountXof === 'number'
                    ? cs.closingAmountXof - expected
                    : null;

              const varianceClass =
                variance === null
                  ? 'text-slate-500'
                  : variance === 0
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : variance > 0
                      ? 'text-amber-600 dark:text-amber-400'
                      : 'text-rose-600 dark:text-rose-400';

              return (
                <div key={cs.id} className="py-3 flex items-start justify-between gap-3">
                  <div className="min-w-0 space-y-0.5">
                    <p className="font-medium text-slate-900 dark:text-white truncate">
                      {formatDateTime(cs.openedAtMs)} → {formatDateTime(cs.closedAtMs)}
                    </p>
                    <p className="text-slate-500 dark:text-slate-400">
                      {b.paymentCount} paiement(s) · Espèces {formatXof(b.cashXof)} · Hors tiroir{' '}
                      {formatXof(b.nonCashXof)}
                    </p>
                    <p className="text-slate-500 dark:text-slate-400">
                      Ouvert par {cs.openedByName}
                      {cs.closedByName ? ` · Clôturé par ${cs.closedByName}` : ''}
                    </p>
                  </div>
                  <div className="text-right shrink-0 space-y-0.5">
                    <p className="font-mono tabular-nums font-semibold text-emerald-600 dark:text-emerald-400">
                      {formatXof(b.totalCollectedXof)}
                    </p>
                    {variance !== null && (
                      <p className={`font-mono tabular-nums font-medium ${varianceClass}`}>
                        Écart : {variance === 0 ? '0 FCFA' : variance > 0 ? `+${formatXof(variance)}` : `-${formatXof(Math.abs(variance))}`}
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
            {closedSessions.length === 0 && (
              <p className="py-4 text-slate-500 text-center">Aucune session clôturée.</p>
            )}
          </div>
        </section>
      </div>

      {/* Collect Payment Modal */}
      <ModalSheet
        open={!!payingOrder}
        onClose={() => setPayingOrder(null)}
        title={payingOrder ? `Encaisser ${payingOrder.ticketNumber}` : ''}
        subtitle={payingOrder?.vehicleLabel}
      >
        {payingOrder && (
          <div className="space-y-4">
            <label className="block">
              <span className="text-xs font-medium text-slate-500">Montant reçu (FCFA)</span>
              <input
                type="number"
                min={100}
                max={Math.max(0, payingOrder.totalXof - payingOrder.amountPaidXof)}
                value={payAmount}
                onChange={(e) => setPayAmount(Number(e.target.value) || 0)}
                className="mt-1 w-full min-h-[44px] px-3.5 rounded-xl bg-slate-50 dark:bg-[#090D14] border border-slate-200 dark:border-slate-700 text-base font-mono tabular-nums"
              />
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(['CASH', 'MOBILE_MONEY', 'CARD'] as PaymentMethod[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setPayMethod(m)}
                  className={`min-h-[42px] rounded-xl border text-xs font-medium cursor-pointer ${
                    payMethod === m
                      ? 'border-sky-500 bg-sky-500/10 text-sky-600 dark:text-sky-300'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {PAYMENT_METHOD_LABEL[m]}
                </button>
              ))}
            </div>
            {payMethod !== 'CASH' && (
              <input
                type="text"
                value={payRef}
                onChange={(e) => setPayRef(e.target.value)}
                placeholder="Référence transaction (Wave, Orange Money…)"
                className="w-full min-h-[42px] px-3.5 rounded-xl bg-slate-50 dark:bg-[#090D14] border border-slate-200 dark:border-slate-700 text-sm"
              />
            )}
            <button
              type="button"
              disabled={busy || payAmount <= 0}
              onClick={() => void handleCollect()}
              className="w-full min-h-[46px] rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold cursor-pointer"
            >
              Valider et émettre le reçu
            </button>
          </div>
        )}
      </ModalSheet>

      {/* Close Session Modal */}
      <ModalSheet
        open={showCloseModal}
        onClose={() => setShowCloseModal(false)}
        title="Clôturer la session de caisse"
        subtitle="Vérification des espèces physiques du tiroir-caisse uniquement"
      >
        {activeCashSession && activeBreakdown && (
          <div className="space-y-4">
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#090D14] border border-slate-200 dark:border-slate-800 space-y-1.5 text-xs">
              <div className="flex justify-between text-slate-600 dark:text-slate-300">
                <span>Fond initial</span>
                <span className="font-mono tabular-nums">
                  {formatXof(activeCashSession.openingAmountXof)}
                </span>
              </div>
              <div className="flex justify-between text-slate-600 dark:text-slate-300">
                <span>+ Espèces encaissées</span>
                <span className="font-mono tabular-nums">
                  {formatXof(activeBreakdown.cashXof)}
                </span>
              </div>
              <div className="pt-1.5 border-t border-slate-200 dark:border-slate-800 flex justify-between font-semibold text-sm text-slate-900 dark:text-white">
                <span>Espèces attendues (tiroir)</span>
                <span className="font-mono tabular-nums text-sky-600 dark:text-sky-400">
                  {formatXof(activeBreakdown.expectedCashXof)}
                </span>
              </div>
              <p className="pt-1 text-[11px] text-slate-500 dark:text-slate-400">
                Hors tiroir : Mobile Money {formatXof(activeBreakdown.mobileMoneyXof)} · Carte{' '}
                {formatXof(activeBreakdown.cardXof)}
              </p>
            </div>

            <label className="block">
              <span className="text-xs font-medium text-slate-500">
                Espèces physiques comptées en caisse (FCFA)
              </span>
              <input
                type="number"
                min={0}
                value={closingInput}
                onChange={(e) => setClosingInput(Number(e.target.value) || 0)}
                className="mt-1 w-full min-h-[44px] px-3.5 rounded-xl bg-slate-50 dark:bg-[#090D14] border border-slate-200 dark:border-slate-700 text-base font-mono tabular-nums"
              />
            </label>

            <div
              className={`p-3 rounded-xl border text-xs flex items-center justify-between font-medium ${
                liveVarianceXof === 0
                  ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                  : liveVarianceXof > 0
                    ? 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300'
                    : 'border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300'
              }`}
            >
              <span>Écart de caisse calculé</span>
              <span className="font-mono tabular-nums font-semibold">
                {formatVariance(liveVarianceXof)}
              </span>
            </div>

            <textarea
              rows={2}
              value={closingNotes}
              onChange={(e) => setClosingNotes(e.target.value)}
              placeholder="Observations (justification d’écart éventuel…)"
              className="w-full p-3 rounded-xl bg-slate-50 dark:bg-[#090D14] border border-slate-200 dark:border-slate-700 text-sm resize-none"
            />
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleCloseSession()}
              className="w-full min-h-[44px] rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-sm font-semibold cursor-pointer"
            >
              Confirmer la clôture
            </button>
          </div>
        )}
      </ModalSheet>

      {/* Receipt Preview */}
      <ModalSheet
        open={!!receiptPreview}
        onClose={() => setReceiptPreview(null)}
        title={receiptPreview ? `Reçu ${receiptPreview.receiptNumber}` : ''}
      >
        {receiptPreview && (
          <div className="space-y-4 font-mono text-xs text-slate-800 dark:text-slate-200">
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#090D14] border border-slate-200 dark:border-slate-800 space-y-2">
              <p className="text-center font-display text-base font-bold text-slate-900 dark:text-white">
                {station?.name}
              </p>
              <p className="text-center text-slate-500">
                {station?.commune || station?.city} {station?.phone ? `· ${station.phone}` : ''}
              </p>
              <div className="border-t border-dashed border-slate-300 dark:border-slate-700 pt-2 space-y-1">
                <div className="flex justify-between"><span>Reçu</span><span>{receiptPreview.receiptNumber}</span></div>
                <div className="flex justify-between"><span>Ticket</span><span>{receiptPreview.ticketNumber}</span></div>
                <div className="flex justify-between"><span>Date</span><span>{formatDateTime(receiptPreview.paidAtMs)}</span></div>
                <div className="flex justify-between"><span>Mode</span><span>{PAYMENT_METHOD_LABEL[receiptPreview.paymentMethod]}</span></div>
                <div className="flex justify-between font-bold text-sm pt-2 border-t border-dashed border-slate-300 dark:border-slate-700">
                  <span>Montant payé</span>
                  <span>{formatXof(receiptPreview.amountXof)}</span>
                </div>
              </div>
              <p className="text-center text-[11px] text-slate-500 pt-2">
                {station?.receiptFooter || 'Merci pour votre confiance !'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => window.print()}
              className="w-full min-h-[42px] rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 font-sans text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>Imprimer le reçu</span>
            </button>
          </div>
        )}
      </ModalSheet>
    </div>
  );
}
