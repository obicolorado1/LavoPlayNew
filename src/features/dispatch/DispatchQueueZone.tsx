import { formatDuration } from '../../lib/format';
import type { WashOrder } from '../../types/domain';

interface DispatchQueueZoneProps {
  queuedOrders: WashOrder[];
  selectedOrderId: string | null;
  onSelect: (orderId: string) => void;
}

/** Zone A : véhicules en attente sélectionnables pour analyse d'affectation. */
export function DispatchQueueZone({ queuedOrders, selectedOrderId, onSelect }: DispatchQueueZoneProps) {
  return (
    <section className="lg:col-span-5 space-y-3">
      <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300">
        Zone A — Véhicules à affecter
      </h3>
      {queuedOrders.length === 0 ? (
        <div className="p-8 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 text-sm text-slate-500 dark:text-slate-400 text-center">
          Aucun véhicule en attente.
        </div>
      ) : (
        <div className="space-y-2.5">
          {queuedOrders.map((ord, idx) => {
            const isSelected = selectedOrderId === ord.id;
            return (
              <button
                key={ord.id}
                type="button"
                onClick={() => onSelect(ord.id)}
                className={`w-full p-4 rounded-2xl border text-left transition-colors cursor-pointer ${
                  isSelected
                    ? 'border-sky-500 bg-sky-500/10'
                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400 font-mono">
                  <span>#{idx + 1} · {ord.ticketNumber}</span>
                  <span>{formatDuration(ord.estimatedDurationMinutes)}</span>
                </div>
                <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-white truncate">
                  {ord.vehicleLabel} · {ord.vehicleCategoryName}
                </p>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 truncate">
                  {ord.servicesSnapshot.map((s) => s.serviceName).join(' · ')}
                </p>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}
