import { KeyRound, Plus } from 'lucide-react';

export type OnboardingMode = 'create' | 'join';

interface OnboardingModeSwitcherProps {
  mode: OnboardingMode;
  onSelectMode: (mode: OnboardingMode) => void;
}

/** Bascule entre création de station et jonction par code d'invitation. */
export function OnboardingModeSwitcher({ mode, onSelectMode }: OnboardingModeSwitcherProps) {
  return (
    <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-[#090D14]">
      <button
        type="button"
        onClick={() => onSelectMode('create')}
        className={`min-h-[38px] rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
          mode === 'create'
            ? 'bg-white dark:bg-sky-600 text-slate-900 dark:text-white shadow-sm'
            : 'text-slate-500'
        }`}
      >
        <Plus className="w-3.5 h-3.5" />
        <span>Nouvelle station</span>
      </button>
      <button
        type="button"
        onClick={() => onSelectMode('join')}
        className={`min-h-[38px] rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
          mode === 'join'
            ? 'bg-white dark:bg-sky-600 text-slate-900 dark:text-white shadow-sm'
            : 'text-slate-500'
        }`}
      >
        <KeyRound className="w-3.5 h-3.5" />
        <span>Code d’invitation</span>
      </button>
    </div>
  );
}
