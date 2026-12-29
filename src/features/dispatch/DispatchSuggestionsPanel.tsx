import { CheckCircle2 } from 'lucide-react';
import type {
  AllocationSuggestion,
  OrderAllocationAnalysis,
} from '../../services/resourceAllocationService';
import type { WashOrder } from '../../types/domain';

interface DispatchSuggestionsPanelProps {
  order: WashOrder;
  analysis: OrderAllocationAnalysis;
  busy: boolean;
  onConfirm: (suggestion: AllocationSuggestion) => void;
}

/** Zone B (haut) : meilleures combinaisons pour le véhicule sélectionné. */
export function DispatchSuggestionsPanel({
  order,
  analysis,
  busy,
  onConfirm,
}: DispatchSuggestionsPanelProps) {
  return (
    <div className="p-5 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 space-y-3">
      <div className="pb-3 border-b border-slate-200 dark:border-slate-800">
        <p className="text-sm font-semibold text-slate-900 dark:text-white">
          Suggestions pour {order.ticketNumber} ({order.vehicleLabel})
        </p>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Les propositions ne réservent rien tant qu’elles ne sont pas confirmées.
        </p>
      </div>

      {analysis.suggestions.length === 0 ? (
        <p className="text-sm text-amber-600 dark:text-amber-400 py-2">
          {analysis.blockingReason || 'Aucune combinaison disponible.'}
        </p>
      ) : (
        <div className="space-y-2.5">
          {analysis.suggestions.slice(0, 3).map((sug, i) => (
            <div
              key={sug.key}
              className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#090D14] border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="min-w-0">
                <p className="text-sm font-semibold text-slate-900 dark:text-white">
                  {sug.bay.name} + {sug.workers.map((w) => w.firstName).join(' & ')}
                  {i === 0 ? ' · Meilleur choix' : ''}
                </p>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  {sug.reasons.join(' · ')}
                </p>
              </div>
              <button
                type="button"
                disabled={busy}
                onClick={() => onConfirm(sug)}
                className="min-h-[40px] px-4 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Confirmer</span>
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
