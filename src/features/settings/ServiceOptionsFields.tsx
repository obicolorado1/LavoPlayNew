import { Plus, Trash2 } from 'lucide-react';
import type { ServiceOption } from '../../types/domain';

interface ServiceOptionsFieldsProps {
  options: ServiceOption[];
  optName: string;
  onOptNameChange: (value: string) => void;
  optPrice: number;
  onOptPriceChange: (value: number) => void;
  optDur: number;
  onOptDurChange: (value: number) => void;
  onAddOption: () => void;
  onRemoveOption: (optionId: string) => void;
}

/** Options / suppléments vendables avec la prestation (prix et durée additionnels). */
export function ServiceOptionsFields({
  options,
  optName,
  onOptNameChange,
  optPrice,
  onOptPriceChange,
  optDur,
  onOptDurChange,
  onAddOption,
  onRemoveOption,
}: ServiceOptionsFieldsProps) {
  return (
      <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-2">
        <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
          Options / suppléments
        </p>
        <div className="grid sm:grid-cols-4 gap-2">
          <input
            type="text"
            value={optName}
            onChange={(e) => onOptNameChange(e.target.value)}
            placeholder="Nom (ex: Cire brillante)"
            className="sm:col-span-2 min-h-[38px] px-3 rounded-lg bg-slate-50 dark:bg-[#090D14] border border-slate-200 dark:border-slate-700 text-xs"
          />
          <input
            type="number"
            min={0}
            step={500}
            value={optPrice}
            onChange={(e) => onOptPriceChange(Number(e.target.value) || 0)}
            placeholder="+ FCFA"
            className="min-h-[38px] px-2.5 rounded-lg bg-slate-50 dark:bg-[#090D14] border border-slate-200 dark:border-slate-700 text-xs font-mono tabular-nums"
          />
          <div className="flex gap-1.5">
            <input
              type="number"
              min={0}
              value={optDur}
              onChange={(e) => onOptDurChange(Number(e.target.value) || 0)}
              placeholder="min"
              className="w-full min-h-[38px] px-2 rounded-lg bg-slate-50 dark:bg-[#090D14] border border-slate-200 dark:border-slate-700 text-xs font-mono tabular-nums"
            />
            <button
              type="button"
              onClick={onAddOption}
              className="min-h-[38px] px-3 rounded-lg bg-slate-900 dark:bg-sky-600 text-white cursor-pointer shrink-0"
              aria-label="Ajouter option"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
        </div>
        {options.map((opt) => (
          <div
            key={opt.id}
            className="flex items-center justify-between px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#090D14] text-xs"
          >
            <span>
              {opt.name} · +{opt.additionalPriceXof.toLocaleString('fr-FR')} FCFA · +{opt.additionalDurationMinutes} min
            </span>
            <button
              type="button"
              onClick={() => onRemoveOption(opt.id)}
              className="text-rose-500 cursor-pointer"
              aria-label="Supprimer option"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>
  );
}
