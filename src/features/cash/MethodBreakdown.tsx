import { formatXof } from '../../lib/format';
import type { PaymentMethod } from '../../types/domain';

export interface MethodTotal {
  method: PaymentMethod;
  label: string;
  isPhysicalCash: boolean;
  amount: number;
}

interface MethodBreakdownProps {
  hasActiveSession: boolean;
  effectiveScope: 'session' | 'today';
  onScopeChange: (scope: 'session' | 'today') => void;
  todayCount: number;
  methodTotals: MethodTotal[];
  breakdownNonCashXof: number;
  breakdownTotalXof: number;
}

/** Répartition des encaissements par mode (session ouverte ou journée). */
export function MethodBreakdown({
  hasActiveSession,
  effectiveScope,
  onScopeChange,
  todayCount,
  methodTotals,
  breakdownNonCashXof,
  breakdownTotalXof,
}: MethodBreakdownProps) {
  return (
  <section className="lg:col-span-5 p-5 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 space-y-3">
    <div className="flex items-center justify-between gap-2">
      <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
        Répartition par mode
      </h3>
      {hasActiveSession ? (
        <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 p-0.5 text-[11px] font-medium">
          <button
            type="button"
            onClick={() => onScopeChange('session')}
            className={`px-2 py-1 rounded-md cursor-pointer ${
              effectiveScope === 'session'
                ? 'bg-sky-600 text-white'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            Session ouverte
          </button>
          <button
            type="button"
            onClick={() => onScopeChange('today')}
            className={`px-2 py-1 rounded-md cursor-pointer ${
              effectiveScope === 'today'
                ? 'bg-sky-600 text-white'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            Aujourd’hui
          </button>
        </div>
      ) : (
        <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
          Aujourd’hui ({todayCount})
        </span>
      )}
    </div>

    <div className="divide-y divide-slate-200/80 dark:divide-slate-800/80 text-sm">
      {methodTotals.map((m) => (
        <div key={m.method} className="py-2.5 flex items-center justify-between gap-2">
          <div>
            <span className="text-slate-700 dark:text-slate-200">{m.label}</span>
            <span className="block text-[11px] text-slate-500 dark:text-slate-400">
              {m.isPhysicalCash ? 'Entre dans le tiroir-caisse' : 'Hors tiroir (numérique / TPE)'}
            </span>
          </div>
          <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-white shrink-0">
            {formatXof(m.amount)}
          </span>
        </div>
      ))}
    </div>

    <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-1 text-xs">
      <div className="flex justify-between text-slate-500 dark:text-slate-400">
        <span>Sous-total non-espèces</span>
        <span className="font-mono tabular-nums">{formatXof(breakdownNonCashXof)}</span>
      </div>
      <div className="flex justify-between font-semibold text-slate-900 dark:text-white">
        <span>
          Total {effectiveScope === 'session' ? 'de la session' : 'du jour'}
        </span>
        <span className="font-mono tabular-nums">{formatXof(breakdownTotalXof)}</span>
      </div>
    </div>
  </section>
  );
}
