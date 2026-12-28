import { AlertTriangle, KeyRound, ShieldCheck } from 'lucide-react';

interface ManagerSessionBannerProps {
  managerName: string;
  managerTitle: string;
  onOpenManagerPin: () => void;
  onOwnerExitVerify: () => void;
}

/** Bandeau « Session Gérant (PIN) » avec retour au mode Propriétaire. */
export function ManagerSessionBanner({
  managerName,
  managerTitle,
  onOpenManagerPin,
  onOwnerExitVerify,
}: ManagerSessionBannerProps) {
  return (
    <div className="px-4 lg:px-8 py-2.5 bg-amber-500/15 border-b border-amber-500/30 text-amber-900 dark:text-amber-200 text-xs flex flex-wrap items-center justify-between gap-2">
      <span className="flex items-center gap-2 font-medium min-w-0">
        <KeyRound className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
        <span className="truncate">
          Session Gérant : <strong>{managerName}</strong> · {managerTitle}
        </span>
      </span>
      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={onOpenManagerPin}
          className="min-h-[30px] px-2.5 rounded-lg border border-amber-600/40 font-medium hover:bg-amber-500/20 cursor-pointer"
        >
          Changer PIN
        </button>
        <button
          type="button"
          onClick={onOwnerExitVerify}
          className="min-h-[30px] px-2.5 rounded-lg bg-slate-900 dark:bg-sky-600 text-white font-semibold inline-flex items-center gap-1 cursor-pointer"
        >
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>Mode Propriétaire</span>
        </button>
      </div>
    </div>
  );
}

interface SuspendedBannerProps {
  lockTitle: string;
  lockMessage: string;
  isOwnerSession: boolean;
  onGoBilling: () => void;
}

/** Bandeau station suspendue / essai expiré (lecture seule). */
export function SuspendedBanner({
  lockTitle,
  lockMessage,
  isOwnerSession,
  onGoBilling,
}: SuspendedBannerProps) {
  return (
    <div className="px-4 lg:px-8 py-2.5 bg-rose-600 text-white text-xs flex flex-wrap items-center justify-between gap-2">
      <span className="flex items-center gap-2 font-medium">
        <AlertTriangle className="w-4 h-4 shrink-0" />
        <span>
          {lockTitle} {lockMessage}
        </span>
      </span>
      {isOwnerSession && (
        <button
          type="button"
          onClick={onGoBilling}
          className="underline font-semibold cursor-pointer"
        >
          Régulariser l’abonnement
        </button>
      )}
    </div>
  );
}
