import { formatXof } from '../../lib/format';
import { ORDER_STATUS_META } from '../../services/washWorkflowService';
import type { WashOrder } from '../../types/domain';

interface OperationalOrdersListProps {
  orders: WashOrder[];
  onOpenOrder: (orderId: string) => void;
}

/** Liste des véhicules déjà en cours ou prêts (filtres En cours / Prêts). */
export function OperationalOrdersList({ orders, onOpenOrder }: OperationalOrdersListProps) {
  return (
    <div className="space-y-3">
      {orders.map((ord) => {
        const meta = ORDER_STATUS_META[ord.status];
        return (
          <div
            key={ord.id}
            onClick={() => onOpenOrder(ord.id)}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => e.key === 'Enter' && onOpenOrder(ord.id)}
            className="p-4 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 hover:border-sky-500/40 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3 cursor-pointer"
          >
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs font-mono text-slate-500 dark:text-slate-400">
                <span>{ord.ticketNumber}</span>
                <span>·</span>
                <span className={`font-sans font-semibold ${meta.textClass}`}>{meta.label}</span>
              </div>
              <p className="mt-1 text-base font-semibold text-slate-900 dark:text-white truncate">
                {ord.vehicleLabel}
              </p>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 truncate">
                {ord.activeBayName ? `${ord.activeBayName} · ` : ''}
                {ord.activeWorkerNames?.join(', ') || 'Équipe non assignée'}
              </p>
            </div>
            <div className="text-left sm:text-right shrink-0">
              <p className="text-sm font-mono tabular-nums font-semibold text-slate-900 dark:text-white">
                {formatXof(ord.totalXof)}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {ord.paymentStatus === 'PAID' ? 'Payé' : 'À encaisser'}
              </p>
            </div>
          </div>
        );
      })}
      {orders.length === 0 && (
        <div className="py-12 text-center rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 text-sm text-slate-500 dark:text-slate-400">
          Aucun véhicule dans cette catégorie actuellement.
        </div>
      )}
    </div>
  );
}
