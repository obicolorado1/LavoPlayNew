import { ModalSheet } from '../../components/ui/ModalSheet';
import { formatXof } from '../../lib/format';
import type { getCashSessionBreakdown } from '../../services/financeRepository';
import type { CashSession } from '../../types/domain';
import { formatVariance } from './cashFormat';

type CashBreakdown = ReturnType<typeof getCashSessionBreakdown>;

interface CloseSessionModalProps {
  open: boolean;
  onClose: () => void;
  session: CashSession | null;
  breakdown: CashBreakdown | null;
  closingInput: number;
  onClosingChange: (value: number) => void;
  closingNotes: string;
  onNotesChange: (value: string) => void;
  liveVarianceXof: number;
  busy: boolean;
  onConfirm: () => void;
}

/** Modale de clôture : espèces attendues vs comptées, écart en direct. */
export function CloseSessionModal({
  open,
  onClose,
  session,
  breakdown,
  closingInput,
  onClosingChange,
  closingNotes,
  onNotesChange,
  liveVarianceXof,
  busy,
  onConfirm,
}: CloseSessionModalProps) {
  return (
  <ModalSheet
    open={open}
    onClose={onClose}
    title="Clôturer la session de caisse"
    subtitle="Vérification des espèces physiques du tiroir-caisse uniquement"
  >
    {session && breakdown && (
      <div className="space-y-4">
        <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#090D14] border border-slate-200 dark:border-slate-800 space-y-1.5 text-xs">
          <div className="flex justify-between text-slate-600 dark:text-slate-300">
            <span>Fond initial</span>
            <span className="font-mono tabular-nums">
              {formatXof(session.openingAmountXof)}
            </span>
          </div>
          <div className="flex justify-between text-slate-600 dark:text-slate-300">
            <span>+ Espèces encaissées</span>
            <span className="font-mono tabular-nums">
              {formatXof(breakdown.cashXof)}
            </span>
          </div>
          <div className="pt-1.5 border-t border-slate-200 dark:border-slate-800 flex justify-between font-semibold text-sm text-slate-900 dark:text-white">
            <span>Espèces attendues (tiroir)</span>
            <span className="font-mono tabular-nums text-sky-600 dark:text-sky-400">
              {formatXof(breakdown.expectedCashXof)}
            </span>
          </div>
          <p className="pt-1 text-[11px] text-slate-500 dark:text-slate-400">
            Hors tiroir : Mobile Money {formatXof(breakdown.mobileMoneyXof)} · Carte{' '}
            {formatXof(breakdown.cardXof)}
          </p>
        </div>
        <label className="block">
          <span className="text-xs font-medium text-slate-500">
            Espèces physiques comptées en caisse (FCFA)
          </span>
          <input
            type="number"
            min={0}
            value={closingInput}
            onChange={(e) => onClosingChange(Number(e.target.value) || 0)}
            className="mt-1 w-full min-h-[44px] px-3.5 rounded-xl bg-slate-50 dark:bg-[#090D14] border border-slate-200 dark:border-slate-700 text-base font-mono tabular-nums"
          />
        </label>
        <div
          className={`p-3 rounded-xl border text-xs flex items-center justify-between font-medium ${
            liveVarianceXof === 0
              ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
              : liveVarianceXof > 0
                ? 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300'
                : 'border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300'
          }`}
        >
          <span>Écart de caisse calculé</span>
          <span className="font-mono tabular-nums font-semibold">
            {formatVariance(liveVarianceXof)}
          </span>
        </div>
        <textarea
          rows={2}
          value={closingNotes}
          onChange={(e) => onNotesChange(e.target.value)}
          placeholder="Observations (justification d’écart éventuel…)"
          className="w-full p-3 rounded-xl bg-slate-50 dark:bg-[#090D14] border border-slate-200 dark:border-slate-700 text-sm resize-none"
        />
        <button
          type="button"
          disabled={busy}
          onClick={() => void onConfirm()}
          className="w-full min-h-[44px] rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-sm font-semibold cursor-pointer"
        >
          Confirmer la clôture
        </button>
      </div>
    )}
  </ModalSheet>
  );
}
