import { formatXof } from '../../lib/format';
import { PAYMENT_STATUS_META } from '../../services/washWorkflowService';
import type { WashOrder } from '../../types/domain';

interface PendingOrdersListProps {
  orders: WashOrder[];
  onSelect: (order: WashOrder, dueXof: number) => void;
}

/** Liste des dossiers en attente d'encaissement (montant dû = bouton d'action). */
export function PendingOrdersList({ orders, onSelect }: PendingOrdersListProps) {
  return (
  <section className="lg:col-span-6 p-5 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800">
    <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white pb-3 border-b border-slate-200 dark:border-slate-800">
      Dossiers à encaisser ({orders.length})
    </h3>
    <div className="divide-y divide-slate-200/80 dark:divide-slate-800/80">
      {orders.map((ord) => {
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
              onClick={() => onSelect(ord, due)}
              className="min-h-[38px] px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold font-mono tabular-nums whitespace-nowrap shrink-0 cursor-pointer"
            >
              {formatXof(due)}
            </button>
          </div>
        );
      })}
      {orders.length === 0 && (
        <p className="py-8 text-sm text-slate-500 text-center">
          Tous les dossiers actifs sont réglés.
        </p>
      )}
    </div>
  </section>
  );
}
