import { Banknote, CheckCircle2, Play, RotateCcw, ShieldCheck, XCircle } from 'lucide-react';
import { formatXof } from '../../lib/format';
import type { PaymentMethod, WashOrder, WashOrderStatus } from '../../types/domain';
import { OrderPayForm } from './OrderPayForm';

interface OrderWorkflowActionsProps {
  order: WashOrder;
  remainingDue: number;
  busy: boolean;
  qualityNote: string;
  onQualityNoteChange: (value: string) => void;
  onTransition: (target: WashOrderStatus, note?: string) => void;
  onClose: () => void;
  onOpenAssign: (orderId: string) => void;
  showPay: boolean;
  onTogglePay: () => void;
  payAmount: number;
  onPayAmountChange: (value: number) => void;
  payMethod: PaymentMethod;
  onPayMethodChange: (method: PaymentMethod) => void;
  onPay: () => void;
}

/**
 * Boutons d'action du workflow selon le statut (+ encaissement intégré).
 * La logique de transition/paiement reste dans WashOrderDetailModal.
 */
export function OrderWorkflowActions({
  order,
  remainingDue,
  busy,
  qualityNote,
  onQualityNoteChange,
  onTransition,
  onClose,
  onOpenAssign,
  showPay,
  onTogglePay,
  payAmount,
  onPayAmountChange,
  payMethod,
  onPayMethodChange,
  onPay,
}: OrderWorkflowActionsProps) {
  return (
    <div className="space-y-3">
      {order.status === 'QUALITY_CHECK' && (
        <input
          type="text"
          value={qualityNote}
          onChange={(e) => onQualityNoteChange(e.target.value)}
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
              onClick={() => void onTransition('IN_PROGRESS', 'Démarrage effectif du lavage')}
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
              onClick={() => void onTransition('QUEUED', 'Retour en file d’attente')}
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
              onClick={() => void onTransition('QUALITY_CHECK', 'Lavage terminé, prêt pour contrôle qualité')}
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
                void onTransition('READY_FOR_PICKUP', qualityNote || 'Contrôle qualité validé')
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
                void onTransition('IN_PROGRESS', qualityNote || 'Reprise demandée après contrôle')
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
            onClick={() => void onTransition('DELIVERED', 'Véhicule restitué au client')}
            className="min-h-[42px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>Marquer comme livré</span>
          </button>
        )}

        {remainingDue > 0 && order.status !== 'CANCELLED' && (
          <button
            type="button"
            onClick={onTogglePay}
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
            onClick={() => void onTransition('CANCELLED', 'Commande annulée')}
            className="min-h-[42px] px-3.5 rounded-xl text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
          >
            <XCircle className="w-4 h-4" />
            <span>Annuler</span>
          </button>
        )}
      </div>

          {showPay && (
            <OrderPayForm
              remainingDue={remainingDue}
              busy={busy}
              payAmount={payAmount}
              onPayAmountChange={onPayAmountChange}
              payMethod={payMethod}
              onPayMethodChange={onPayMethodChange}
              onPay={onPay}
            />
          )}
    </div>
  );
}
