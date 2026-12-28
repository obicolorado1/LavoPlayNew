import { formatXof } from '../../lib/format';
import { ORDER_STATUS_META, PAYMENT_STATUS_META } from '../../services/washWorkflowService';
import type { WashOrder } from '../../types/domain';

/** Cartes de synthèse : statut, paiement, total et reste à payer. */
export function OrderSummaryCards({ order, remainingDue }: { order: WashOrder; remainingDue: number }) {
  const statusMeta = ORDER_STATUS_META[order.status];
  const payMeta = PAYMENT_STATUS_META[order.paymentStatus];
  return (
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
  );
}
