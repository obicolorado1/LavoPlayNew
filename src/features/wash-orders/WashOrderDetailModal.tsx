import { collection, getDocs, limit, orderBy, query } from 'firebase/firestore';
import { Banknote, CheckCircle2, Play, RotateCcw, ShieldCheck, XCircle } from 'lucide-react';
import { useEffect, useState } from 'react';
import { ModalSheet } from '../../components/ui/ModalSheet';
import { useAuth } from '../../context/AuthContext';
import { useStationData } from '../../context/StationDataContext';
import { db } from '../../lib/firebase';
import { formatClockTime, formatDuration, formatXof } from '../../lib/format';
import { getCashSessionBreakdown, recordPaymentAtomic } from '../../services/financeRepository';
import { transitionWashOrderAtomic } from '../../services/operationsRepository';
import {
  ORDER_STATUS_META,
  PAYMENT_METHOD_LABEL,
  PAYMENT_STATUS_META,
} from '../../services/washWorkflowService';
import type { PaymentMethod, WashOrderEvent, WashOrderStatus } from '../../types/domain';

interface WashOrderDetailModalProps {
  orderId: string | null;
  onClose: () => void;
  onOpenAssign: (orderId: string) => void;
  onToast: (msg: string) => void;
}

export function WashOrderDetailModal({
  orderId,
  onClose,
  onOpenAssign,
  onToast,
}: WashOrderDetailModalProps) {
  const { user, actorDisplayName, activeStationId } = useAuth();
  const { washOrders, payments, activeCashSession } = useStationData();
  const [events, setEvents] = useState<WashOrderEvent[]>([]);
  const [qualityNote, setQualityNote] = useState('');
  const [showPay, setShowPay] = useState(false);
  const [payAmount, setPayAmount] = useState(0);
  const [payMethod, setPayMethod] = useState<PaymentMethod>('CASH');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const order = washOrders.find((o) => o.id === orderId) ?? null;

  useEffect(() => {
    if (!activeStationId || !orderId) {
      setEvents([]);
      return;
    }
    setShowPay(false);
    setQualityNote('');
    setError('');
    void (async () => {
      try {
        const snap = await getDocs(
          query(
            collection(db, 'stations', activeStationId, 'washOrders', orderId, 'events'),
            orderBy('createdAt', 'desc'),
            limit(25),
          ),
        );
        setEvents(
          snap.docs.map((d) => {
            const data = d.data();
            const ts = data.createdAt?.toMillis?.() ?? 0;
            return {
              id: d.id,
              eventType: data.eventType as string,
              previousStatus: data.previousStatus as string,
              newStatus: data.newStatus as string,
              description: data.description as string,
              performedBy: data.performedBy as string,
              performedByName: data.performedByName as string,
              createdAtMs: ts,
            };
          }),
        );
      } catch {
        setEvents([]);
      }
    })();
  }, [activeStationId, orderId, order?.status, order?.amountPaidXof]);

  if (!order) return null;

  const statusMeta = ORDER_STATUS_META[order.status];
  const payMeta = PAYMENT_STATUS_META[order.paymentStatus];
  const remainingDue = Math.max(0, order.totalXof - order.amountPaidXof);

  const runTransition = async (targetStatus: WashOrderStatus, note?: string) => {
    if (!activeStationId || !user) return;
    setBusy(true);
    setError('');
    try {
      await transitionWashOrderAtomic({
        stationId: activeStationId,
        orderId: order.id,
        targetStatus,
        userId: user.uid,
        userName: actorDisplayName,
        note,
      });
      onToast(`${order.ticketNumber} → ${ORDER_STATUS_META[targetStatus].label}`);
      setQualityNote('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Transition impossible.');
    } finally {
      setBusy(false);
    }
  };

  const handlePay = async () => {
    if (!activeStationId || !user) return;
    const amount = payAmount > 0 ? payAmount : remainingDue;
    if (amount <= 0) return;
    setBusy(true);
    setError('');
    try {
      const sessionBreakdown = activeCashSession
        ? getCashSessionBreakdown(activeCashSession, payments)
        : null;
      const res = await recordPaymentAtomic({
        stationId: activeStationId,
        washOrderId: order.id,
        amountXof: amount,
        paymentMethod: payMethod,
        cashSessionId: activeCashSession?.id,
        legacySessionBreakdown: sessionBreakdown
          ? {
              cashXof: sessionBreakdown.cashXof,
              mobileMoneyXof: sessionBreakdown.mobileMoneyXof,
              cardXof: sessionBreakdown.cardXof,
            }
          : undefined,
        userId: user.uid,
        userName: actorDisplayName,
      });
      onToast(`Paiement enregistré · Reçu ${res.receiptNumber}`);
      setShowPay(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Échec du paiement.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <ModalSheet
      open={!!order}
      onClose={onClose}
      title={`${order.ticketNumber} — ${order.vehicleLabel}`}
      subtitle={`${order.vehicleCategoryName} · ${order.registrationNumber || 'Sans plaque'} · ${statusMeta.label}`}
      maxWidthClass="max-w-2xl"
    >
      <div className="space-y-5">
        {/* Status & Financial Summary */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#090D14] border border-slate-200 dark:border-slate-800">
            <p className="text-[11px] text-slate-500">Statut</p>
            <p className={`mt-1 text-xs font-semibold ${statusMeta.textClass}`}>
              {statusMeta.label}
            </p>
          </div>
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#090D14] border border-slate-200 dark:border-slate-800">
            <p className="text-[11px] text-slate-500">Paiement</p>
            <p className={`mt-1 text-xs font-semibold ${payMeta.textClass}`}>
              {payMeta.label}
            </p>
          </div>
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#090D14] border border-slate-200 dark:border-slate-800">
            <p className="text-[11px] text-slate-500">Montant total</p>
            <p className="mt-1 text-xs font-mono tabular-nums font-semibold text-slate-900 dark:text-white">
              {formatXof(order.totalXof)}
            </p>
          </div>
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#090D14] border border-slate-200 dark:border-slate-800">
            <p className="text-[11px] text-slate-500">Reste à payer</p>
            <p className="mt-1 text-xs font-mono tabular-nums font-semibold text-slate-900 dark:text-white">
              {formatXof(remainingDue)}
            </p>
          </div>
        </div>

        {/* Assignment Info */}
        <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#090D14] border border-slate-200 dark:border-slate-800 text-xs space-y-1.5">
          <div className="flex justify-between gap-2">
            <span className="text-slate-500">Client</span>
            <span className="font-medium text-slate-900 dark:text-slate-100">
              {order.customerName || 'Client de passage'}
              {order.customerPhone ? ` · ${order.customerPhone}` : ''}
            </span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-slate-500">Baie</span>
            <span className="font-medium text-slate-900 dark:text-slate-100">
              {order.activeBayName || 'Non affectée'}
            </span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-slate-500">Équipe</span>
            <span className="font-medium text-slate-900 dark:text-slate-100">
              {order.activeWorkerNames?.join(', ') || 'Non affectée'}
            </span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-slate-500">Arrivée / Début / Fin</span>
            <span className="font-mono tabular-nums text-slate-700 dark:text-slate-300">
              {formatClockTime(order.arrivalAtMs)} · {formatClockTime(order.startedAtMs)} ·{' '}
              {formatClockTime(order.completedAtMs)}
            </span>
          </div>
          {order.actualDurationMinutes ? (
            <div className="flex justify-between gap-2">
              <span className="text-slate-500">Durée effective</span>
              <span className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
                {formatDuration(order.actualDurationMinutes)} (estimé {formatDuration(order.estimatedDurationMinutes)})
              </span>
            </div>
          ) : null}
        </div>

        {/* Services Snapshot */}
        <div>
          <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">
            Prestations (tarifs historisés)
          </h3>
          <div className="divide-y divide-slate-200 dark:divide-slate-800 border-y border-slate-200 dark:border-slate-800">
            {order.servicesSnapshot.map((s) => (
              <div key={s.serviceId} className="py-2.5 flex items-center justify-between gap-3 text-sm">
                <div className="min-w-0">
                  <p className="font-medium text-slate-900 dark:text-slate-100 truncate">
                    {s.serviceName}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {s.categoryName} · {formatDuration(s.durationMinutes)}
                    {s.options.length > 0 ? ` · +${s.options.map((o) => o.name).join(', ')}` : ''}
                  </p>
                </div>
                <span className="font-mono tabular-nums text-slate-900 dark:text-slate-100 shrink-0">
                  {formatXof(s.subtotalXof)}
                </span>
              </div>
            ))}
          </div>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-600 dark:text-rose-300">
            {error}
          </div>
        )}

        {/* Workflow Actions */}
        <div className="space-y-3">
          {order.status === 'QUALITY_CHECK' && (
            <input
              type="text"
              value={qualityNote}
              onChange={(e) => setQualityNote(e.target.value)}
              placeholder="Note de contrôle qualité ou motif de reprise…"
              className="w-full min-h-[42px] px-3.5 rounded-xl bg-slate-50 dark:bg-[#090D14] border border-slate-200 dark:border-slate-700 text-sm"
            />
          )}

          <div className="flex flex-wrap gap-2">
            {order.status === 'QUEUED' && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenAssign(order.id);
                }}
                className="min-h-[42px] px-4 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold cursor-pointer"
              >
                Affecter une baie &amp; laveurs
              </button>
            )}

            {order.status === 'ASSIGNED' && (
              <>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void runTransition('IN_PROGRESS', 'Démarrage effectif du lavage')}
                  className="min-h-[42px] px-4 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Play className="w-4 h-4" />
                  <span>Démarrer le lavage</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenAssign(order.id);
                  }}
                  className="min-h-[42px] px-4 rounded-xl border border-sky-500/40 text-sky-600 dark:text-sky-300 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Réaffecter</span>
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void runTransition('QUEUED', 'Retour en file d’attente')}
                  className="min-h-[42px] px-4 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <span>Remettre en file</span>
                </button>
              </>
            )}

            {order.status === 'IN_PROGRESS' && (
              <>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void runTransition('QUALITY_CHECK', 'Lavage terminé, prêt pour contrôle qualité')}
                  className="min-h-[42px] px-4 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span>Passer au contrôle qualité</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenAssign(order.id);
                  }}
                  className="min-h-[42px] px-4 rounded-xl border border-sky-500/40 text-sky-600 dark:text-sky-300 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Réaffecter</span>
                </button>
              </>
            )}

            {order.status === 'QUALITY_CHECK' && (
              <>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    void runTransition('READY_FOR_PICKUP', qualityNote || 'Contrôle qualité validé')
                  }
                  className="min-h-[42px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Valider et libérer la baie</span>
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    void runTransition('IN_PROGRESS', qualityNote || 'Reprise demandée après contrôle')
                  }
                  className="min-h-[42px] px-4 rounded-xl border border-amber-500/40 text-amber-600 dark:text-amber-300 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Demander une reprise</span>
                </button>
              </>
            )}

            {order.status === 'READY_FOR_PICKUP' && (
              <button
                type="button"
                disabled={busy}
                onClick={() => void runTransition('DELIVERED', 'Véhicule restitué au client')}
                className="min-h-[42px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Marquer comme livré</span>
              </button>
            )}

            {remainingDue > 0 && order.status !== 'CANCELLED' && (
              <button
                type="button"
                onClick={() => {
                  setPayAmount(remainingDue);
                  setShowPay((v) => !v);
                }}
                className="min-h-[42px] px-4 rounded-xl border border-emerald-500/40 text-emerald-700 dark:text-emerald-300 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Banknote className="w-4 h-4" />
                <span>Encaisser ({formatXof(remainingDue)})</span>
              </button>
            )}

            {['QUEUED', 'ASSIGNED', 'IN_PROGRESS'].includes(order.status) && (
              <button
                type="button"
                disabled={busy}
                onClick={() => void runTransition('CANCELLED', 'Commande annulée')}
                className="min-h-[42px] px-3.5 rounded-xl text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
              >
                <XCircle className="w-4 h-4" />
                <span>Annuler</span>
              </button>
            )}
          </div>

          {showPay && remainingDue > 0 && (
            <div className="p-4 rounded-xl bg-emerald-500/8 border border-emerald-500/30 space-y-3">
              <div className="grid sm:grid-cols-2 gap-3">
                <label className="block">
                  <span className="text-xs text-slate-600 dark:text-slate-300">Montant (FCFA)</span>
                  <input
                    type="number"
                    min={100}
                    max={remainingDue}
                    value={payAmount}
                    onChange={(e) => setPayAmount(Number(e.target.value) || 0)}
                    className="mt-1 w-full min-h-[42px] px-3 rounded-xl bg-white dark:bg-[#090D14] border border-slate-300 dark:border-slate-700 text-sm font-mono tabular-nums"
                  />
                </label>
                <label className="block">
                  <span className="text-xs text-slate-600 dark:text-slate-300">Mode</span>
                  <select
                    value={payMethod}
                    onChange={(e) => setPayMethod(e.target.value as PaymentMethod)}
                    className="mt-1 w-full min-h-[42px] px-3 rounded-xl bg-white dark:bg-[#090D14] border border-slate-300 dark:border-slate-700 text-sm"
                  >
                    {(['CASH', 'MOBILE_MONEY', 'CARD'] as PaymentMethod[]).map((m) => (
                      <option key={m} value={m}>
                        {PAYMENT_METHOD_LABEL[m]}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <button
                type="button"
                disabled={busy || payAmount <= 0}
                onClick={() => void handlePay()}
                className="w-full min-h-[42px] rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold cursor-pointer"
              >
                Confirmer l’encaissement
              </button>
            </div>
          )}
        </div>

        {/* Audit Timeline */}
        <div>
          <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">
            Historique opérationnel
          </h3>
          <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
            {events.map((evt) => (
              <div
                key={evt.id}
                className="py-2 px-3 rounded-xl bg-slate-50 dark:bg-[#090D14] border border-slate-200/70 dark:border-slate-800 text-xs flex items-start justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="text-slate-800 dark:text-slate-200">{evt.description}</p>
                  <p className="mt-0.5 text-[11px] text-slate-500">Par {evt.performedByName}</p>
                </div>
                <span className="font-mono text-[11px] text-slate-400 shrink-0">
                  {formatClockTime(evt.createdAtMs)}
                </span>
              </div>
            ))}
            {events.length === 0 && (
              <p className="text-xs text-slate-500 py-2">Aucun événement récent.</p>
            )}
          </div>
        </div>
      </div>
    </ModalSheet>
  );
}
