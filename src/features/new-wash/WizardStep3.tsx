import { formatDuration, formatXof } from '../../lib/format';
import type { OrderServiceSnapshot, PriorityLevel } from '../../types/domain';

interface WizardStep3Props {
  brandModel: string;
  effVehCatName: string | undefined;
  registrationNumber: string;
  snapshots: OrderServiceSnapshot[];
  pkgDiscount: number;
  estimatedDurationMinutes: number;
  totalXof: number;
  subtotalXof: number;
  discountXof: number;
  onDiscountChange: (value: number) => void;
  priority: PriorityLevel;
  onPriorityChange: (priority: PriorityLevel) => void;
  priorityReason: string;
  onPriorityReasonChange: (value: string) => void;
  notes: string;
  onNotesChange: (value: string) => void;
}

/** Étape 3 : récapitulatif chiffré, remise, priorité et consignes. */
export function WizardStep3({
  brandModel,
  effVehCatName,
  registrationNumber,
  snapshots,
  pkgDiscount,
  estimatedDurationMinutes,
  totalXof,
  subtotalXof,
  discountXof,
  onDiscountChange,
  priority,
  onPriorityChange,
  priorityReason,
  onPriorityReasonChange,
  notes,
  onNotesChange,
}: WizardStep3Props) {
  return (
    <div className="space-y-4">
      <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#090D14] border border-slate-200 dark:border-slate-800 space-y-2.5">
        <div className="flex items-center justify-between text-sm">
          <span className="text-slate-500 dark:text-slate-400">Véhicule</span>
          <span className="font-semibold text-slate-900 dark:text-white">
            {brandModel || effVehCatName} · {registrationNumber || 'Sans plaque'}
          </span>
        </div>
        <div className="border-t border-slate-200 dark:border-slate-800 pt-2.5 space-y-1.5">
          {snapshots.map((s) => (
            <div key={s.serviceId} className="flex items-center justify-between text-sm">
              <span className="text-slate-700 dark:text-slate-300 truncate pr-2">
                {s.serviceName}
                {s.options.length > 0 ? ` (+${s.options.map((o) => o.name).join(', ')})` : ''}
              </span>
              <span className="font-mono tabular-nums text-slate-900 dark:text-slate-100 shrink-0">
                {formatXof(s.subtotalXof)}
              </span>
            </div>
          ))}
        </div>
        {pkgDiscount > 0 && (
          <div className="flex items-center justify-between text-xs text-emerald-600 dark:text-emerald-400">
            <span>Avantage forfait</span>
            <span className="font-mono tabular-nums">-{formatXof(pkgDiscount)}</span>
          </div>
        )}
        <div className="flex items-center justify-between pt-2.5 border-t border-slate-200 dark:border-slate-800">
          <span className="text-sm font-semibold text-slate-900 dark:text-white">
            Total · ~{formatDuration(estimatedDurationMinutes)}
          </span>
          <span className="text-lg font-mono tabular-nums font-bold text-sky-600 dark:text-sky-400">
            {formatXof(totalXof)}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <label className="block">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Remise (FCFA)
          </span>
          <input
            type="number"
            min={0}
            max={subtotalXof}
            step={500}
            value={discountXof}
            onChange={(e) => onDiscountChange(Math.max(0, Number(e.target.value) || 0))}
            className="mt-1.5 w-full min-h-[44px] px-3.5 rounded-xl bg-slate-50 dark:bg-[#090D14] border border-slate-200 dark:border-slate-700 text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-sky-500"
          />
        </label>

        <div>
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Priorité d’entrée
          </span>
          <div className="mt-1.5 grid grid-cols-3 gap-1.5">
            {(['NORMAL', 'PRIORITY', 'URGENT'] as PriorityLevel[]).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => onPriorityChange(p)}
                className={`min-h-[44px] rounded-xl text-xs font-medium border cursor-pointer transition-colors ${
                  priority === p
                    ? p === 'URGENT'
                      ? 'border-rose-500 bg-rose-500/15 text-rose-600 dark:text-rose-300'
                      : p === 'PRIORITY'
                        ? 'border-amber-500 bg-amber-500/15 text-amber-700 dark:text-amber-300'
                        : 'border-sky-500 bg-sky-500/15 text-sky-700 dark:text-sky-300'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                }`}
              >
                {p === 'NORMAL' ? 'Normale' : p === 'PRIORITY' ? 'Prioritaire' : 'Urgente'}
              </button>
            ))}
          </div>
        </div>
      </div>

      {priority !== 'NORMAL' && (
        <input
          type="text"
          value={priorityReason}
          onChange={(e) => onPriorityReasonChange(e.target.value)}
          placeholder="Motif de priorité (obligatoire pour l’historique)"
          className="w-full min-h-[44px] px-3.5 rounded-xl bg-slate-50 dark:bg-[#090D14] border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
        />
      )}

      <textarea
        rows={2}
        value={notes}
        onChange={(e) => onNotesChange(e.target.value)}
        placeholder="Consignes particulières (rayure existante, coffre fragile…)"
        className="w-full p-3.5 rounded-xl bg-slate-50 dark:bg-[#090D14] border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500 resize-none"
      />
    </div>
  );
}
