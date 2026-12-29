import { formatDuration, formatXof } from '../../lib/format';
import type { WashOrder } from '../../types/domain';

/** Prestations aux tarifs historisés au moment de la commande. */
export function OrderServicesSnapshot({ order }: { order: WashOrder }) {
  return (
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
  );
}
