import { collection, getDocs, limit, orderBy, query } from 'firebase/firestore';
import { useEffect, useState } from 'react';
import { ModalSheet } from '../../components/ui/ModalSheet';
import { useAuth } from '../../context/AuthContext';
import { useStationData } from '../../context/StationDataContext';
import { db } from '../../lib/firebase';
import { getCashSessionBreakdown, recordPaymentAtomic } from '../../services/financeRepository';
import { transitionWashOrderAtomic } from '../../services/operationsRepository';
import { ORDER_STATUS_META } from '../../services/washWorkflowService';
import type { PaymentMethod, WashOrderEvent, WashOrderStatus } from '../../types/domain';
import { OrderAssignmentInfo } from './OrderAssignmentInfo';
import { OrderAuditTimeline } from './OrderAuditTimeline';
import { OrderServicesSnapshot } from './OrderServicesSnapshot';
import { OrderSummaryCards } from './OrderSummaryCards';
import { OrderWorkflowActions } from './OrderWorkflowActions';

interface WashOrderDetailModalProps {
  orderId: string | null;
  onClose: () => void;
  onOpenAssign: (orderId: string) => void;
  onToast: (msg: string) => void;
}

/**
 * Détail d'une commande : synthèse, affectation, prestations figées,
 * actions de workflow + encaissement, historique. Les sections
 * d'affichage vivent dans des composants dédiés du même dossier
 * (Phase 8) ; transitions et paiement restent transactionnels ici.
 */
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
        <OrderSummaryCards order={order} remainingDue={remainingDue} />

        <OrderAssignmentInfo order={order} />

        <OrderServicesSnapshot order={order} />

        {error && (
          <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-600 dark:text-rose-300">
            {error}
          </div>
        )}

        <OrderWorkflowActions
          order={order}
          remainingDue={remainingDue}
          busy={busy}
          qualityNote={qualityNote}
          onQualityNoteChange={setQualityNote}
          onTransition={(target, note) => void runTransition(target, note)}
          onClose={onClose}
          onOpenAssign={onOpenAssign}
          showPay={showPay}
          onTogglePay={() => {
            setPayAmount(remainingDue);
            setShowPay((v) => !v);
          }}
          payAmount={payAmount}
          onPayAmountChange={setPayAmount}
          payMethod={payMethod}
          onPayMethodChange={setPayMethod}
          onPay={() => void handlePay()}
        />

        <OrderAuditTimeline events={events} />
      </div>
    </ModalSheet>
  );
}
