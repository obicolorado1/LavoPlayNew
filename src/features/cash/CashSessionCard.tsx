import { formatXof } from '../../lib/format';
import type { CashSession } from '../../types/domain';
import type { getCashSessionBreakdown } from '../../services/financeRepository';

type CashBreakdown = ReturnType<typeof getCashSessionBreakdown>;

interface CashSessionCardProps {
  session: CashSession | null;
  breakdown: CashBreakdown | null;
  totalUnpaidXof: number;
  unpaidCount: number;
  openingInput: number;
  onOpeningChange: (value: number) => void;
  busy: boolean;
  onOpen: () => void;
  onRequestClose: () => void;
}

/** Carte de session de caisse : état ouvert (fond, espèces attendues…) ou formulaire d'ouverture. */
export function CashSessionCard({
  session: activeCashSession,
  breakdown: activeBreakdown,
  totalUnpaidXof,
  unpaidCount,
  openingInput,
  onOpeningChange,
  busy,
  onOpen,
  onRequestClose,
}: CashSessionCardProps) {
  return (
  <div className="p-5 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
    {activeCashSession && activeBreakdown ? (
      <>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-6 flex-1">
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Fond initial</p>
            <p className="mt-1 font-mono tabular-nums text-base font-semibold text-slate-900 dark:text-white">
              {formatXof(activeCashSession.openingAmountXof)}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
              Ouvert par {activeCashSession.openedByName}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Espèces attendues (tiroir)
            </p>
            <p className="mt-1 font-mono tabular-nums text-base font-semibold text-sky-600 dark:text-sky-400">
              {formatXof(activeBreakdown.expectedCashXof)}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
              Fond + {formatXof(activeBreakdown.cashXof)}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Total encaissé (session)
            </p>
            <p className="mt-1 font-mono tabular-nums text-base font-semibold text-emerald-600 dark:text-emerald-400">
              {formatXof(activeBreakdown.totalCollectedXof)}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
              dont {formatXof(activeBreakdown.nonCashXof)} hors tiroir
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Reste à encaisser</p>
            <p className="mt-1 font-mono tabular-nums text-base font-semibold text-amber-600 dark:text-amber-400">
              {formatXof(totalUnpaidXof)}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
              {unpaidCount} dossier(s)
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onRequestClose}
          className="min-h-[42px] px-4 rounded-xl border border-rose-500/40 text-rose-600 dark:text-rose-400 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer self-start lg:self-auto"
        >
          Clôturer la caisse
        </button>
      </>
    ) : (
      <>
        <div>
          <p className="text-sm font-semibold text-slate-900 dark:text-white">
            Aucune session de caisse ouverte
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Ouvrez la caisse du jour pour suivre les espèces du tiroir et les encaissements numériques.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <input
            type="number"
            min={0}
            step={1000}
            value={openingInput}
            onChange={(e) => onOpeningChange(Number(e.target.value) || 0)}
            className="w-36 min-h-[42px] px-3 rounded-xl bg-slate-50 dark:bg-[#090D14] border border-slate-200 dark:border-slate-700 text-sm font-mono tabular-nums"
          />
          <button
            type="button"
            disabled={busy}
            onClick={() => void onOpen()}
            className="min-h-[42px] px-4 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
          >
            Ouvrir la caisse
          </button>
        </div>
      </>
    )}
  </div>
  );
}
