import { formatClockTime } from '../../lib/format';
import type { WashOrderEvent } from '../../types/domain';

/** Historique opérationnel horodaté de la commande. */
export function OrderAuditTimeline({ events }: { events: WashOrderEvent[] }) {
  return (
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
  );
}
