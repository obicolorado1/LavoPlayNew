import { formatClockTime, formatDuration } from '../../lib/format';
import type { WashOrder } from '../../types/domain';

/** Informations d'affectation : client, baie, équipe, temps et durée. */
export function OrderAssignmentInfo({ order }: { order: WashOrder }) {
  return (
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
  );
}
