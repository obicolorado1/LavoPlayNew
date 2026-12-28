import { ArrowLeft, WifiOff } from 'lucide-react';
import { formatXof } from '../../lib/format';

interface WizardFooterProps {
  step: 1 | 2 | 3;
  totalXof: number;
  submitting: boolean;
  isOnline: boolean;
  onBack: () => void;
  onNext: () => void;
  onSubmit: () => void;
}

/** Pied du wizard : Retour / Continuer (avec total courant) / Validation. */
export function WizardFooter({
  step,
  totalXof,
  submitting,
  isOnline,
  onBack,
  onNext,
  onSubmit,
}: WizardFooterProps) {
  return (
    <div className="flex items-center justify-between gap-3">
      {step > 1 ? (
        <button
          type="button"
          onClick={onBack}
          className="min-h-[44px] px-4 rounded-xl border border-slate-300 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Retour</span>
        </button>
      ) : (
        <div className="text-xs text-slate-500 dark:text-slate-400">
          Étape {step}/3
        </div>
      )}

      {step < 3 ? (
        <button
          type="button"
          onClick={onNext}
          className="min-h-[44px] px-6 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-sm font-semibold cursor-pointer"
        >
          Continuer · {formatXof(totalXof)}
        </button>
      ) : (
        <button
          type="button"
          disabled={submitting}
          onClick={() => void onSubmit()}
          className="min-h-[44px] px-6 rounded-xl bg-sky-600 hover:bg-sky-500 disabled:opacity-60 text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
        >
          {!isOnline && <WifiOff className="w-4 h-4" />}
          <span>{submitting ? 'Validation…' : isOnline ? 'Valider l’entrée en file' : 'Enregistrer hors ligne'}</span>
        </button>
      )}
    </div>
  );
}
