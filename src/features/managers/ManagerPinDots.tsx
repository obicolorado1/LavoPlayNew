import { Lock, ShieldCheck } from 'lucide-react';

interface ManagerPinDotsProps {
  pinLength: number;
  isLocked: boolean;
  remainingLockSec: number;
  error: string;
  checking: boolean;
}

/** Pastilles de saisie PIN et message d'état (verrouillage, erreur, vérification). */
export function ManagerPinDots({
  pinLength,
  isLocked,
  remainingLockSec,
  error,
  checking,
}: ManagerPinDotsProps) {
  return (
    <div className="py-2 flex flex-col items-center gap-3">
      <div className="flex items-center gap-3.5">
        {[0, 1, 2, 3, 4].map((idx) => {
          const filled = idx < pinLength;
          return (
            <div
              key={idx}
              className={`w-4 h-4 rounded-full border-2 transition-all ${
                filled
                  ? 'bg-sky-500 border-sky-500 scale-110'
                  : 'border-slate-300 dark:border-slate-600 bg-transparent'
              }`}
            />
          );
        })}
      </div>

      {isLocked ? (
        <p className="text-xs font-medium text-rose-500 flex items-center gap-1.5">
          <Lock className="w-3.5 h-3.5" />
          <span>Verrouillé · réessayez dans {remainingLockSec} s</span>
        </p>
      ) : error ? (
        <p className="text-xs font-medium text-rose-500 text-center">{error}</p>
      ) : checking ? (
        <p className="text-xs text-sky-500 font-medium">Vérification…</p>
      ) : (
        <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
          <span>PIN chiffré (SHA-256) · verrouillage auto</span>
        </p>
      )}
    </div>
  );
}
