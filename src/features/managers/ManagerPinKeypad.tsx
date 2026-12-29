import { Delete } from 'lucide-react';

const DIGITS = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];

interface ManagerPinKeypadProps {
  disabled: boolean;
  pinLength: number;
  onDigit: (digit: string) => void;
  onClear: () => void;
  onDelete: () => void;
}

/** Clavier tactile PIN : chiffres 1-9, Effacer, 0 et suppression dernier chiffre. */
export function ManagerPinKeypad({
  disabled,
  pinLength,
  onDigit,
  onClear,
  onDelete,
}: ManagerPinKeypadProps) {
  return (
    <div className="grid grid-cols-3 gap-2.5 max-w-[280px] mx-auto">
      {DIGITS.map((d) => (
        <button
          key={d}
          type="button"
          disabled={disabled}
          onClick={() => onDigit(d)}
          className="min-h-[58px] rounded-2xl bg-slate-100 dark:bg-[#0B111D] hover:bg-slate-200 dark:hover:bg-slate-800 active:scale-[0.96] border border-slate-200/80 dark:border-slate-800 text-2xl font-mono font-semibold tabular-nums text-slate-900 dark:text-white transition-all cursor-pointer disabled:opacity-40"
        >
          {d}
        </button>
      ))}
      <button
        type="button"
        disabled={disabled || pinLength === 0}
        onClick={onClear}
        className="min-h-[58px] rounded-2xl border border-slate-200/80 dark:border-slate-800 text-xs font-medium text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer disabled:opacity-40"
      >
        Effacer
      </button>
      <button
        type="button"
        disabled={disabled}
        onClick={() => onDigit('0')}
        className="min-h-[58px] rounded-2xl bg-slate-100 dark:bg-[#0B111D] hover:bg-slate-200 dark:hover:bg-slate-800 active:scale-[0.96] border border-slate-200/80 dark:border-slate-800 text-2xl font-mono font-semibold tabular-nums text-slate-900 dark:text-white transition-all cursor-pointer disabled:opacity-40"
      >
        0
      </button>
      <button
        type="button"
        disabled={disabled || pinLength === 0}
        onClick={onDelete}
        aria-label="Supprimer le dernier chiffre"
        className="min-h-[58px] rounded-2xl border border-slate-200/80 dark:border-slate-800 inline-flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-[0.96] cursor-pointer disabled:opacity-40"
      >
        <Delete className="w-5 h-5" />
      </button>
    </div>
  );
}
