import { AlertTriangle } from 'lucide-react';
import { formatDuration } from '../../lib/format';
import type {
  AllocationSuggestion,
  OrderAllocationAnalysis,
} from '../../services/resourceAllocationService';

interface AllocationSuggestionsProps {
  analysis: OrderAllocationAnalysis;
  submittingKey: string;
  onValidate: (suggestion: AllocationSuggestion) => void;
}

/** Mode assisté : combinaisons baie + équipe recommandées, meilleure en tête. */
export function AllocationSuggestions({ analysis, submittingKey, onValidate }: AllocationSuggestionsProps) {
  return (
    <div className="space-y-3">
      {analysis.suggestions.length === 0 ? (
        <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-semibold text-amber-800 dark:text-amber-300">
              {analysis.blockingReason || 'Aucune combinaison compatible actuellement.'}
            </p>
            <p className="mt-1 text-xs text-amber-700/90 dark:text-amber-300/80">
              Libérez une baie ou vérifiez les disponibilités et compétences de l’équipe.
            </p>
          </div>
        </div>
      ) : (
        analysis.suggestions.map((sug, idx) => (
          <div
            key={sug.key}
            className={`p-4 rounded-xl border transition-colors ${
              idx === 0
                ? 'border-sky-500/60 bg-sky-500/8'
                : 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#090D14]'
            }`}
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
                  <span>{sug.bay.name}</span>
                  {idx === 0 && (
                    <span className="text-xs font-medium text-sky-600 dark:text-sky-400">
                      · Recommandé
                    </span>
                  )}
                </div>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                  Équipe : {sug.workers.map((w) => w.firstName).join(', ')} · ~
                  {formatDuration(sug.estimatedDurationMinutes)}
                </p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {sug.reasons.join(' · ')}
                </p>
              </div>
              <button
                type="button"
                disabled={!!submittingKey}
                onClick={() => onValidate(sug)}
                className="min-h-[42px] px-4 rounded-xl bg-sky-600 hover:bg-sky-500 disabled:opacity-60 text-white text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
              >
                {submittingKey === sug.key ? 'Affectation…' : 'Valider'}
              </button>
            </div>
          </div>
        ))
      )}
    </div>
  );
}
