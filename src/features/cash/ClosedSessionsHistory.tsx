import { formatDateTime, formatXof } from '../../lib/format';
import { getCashSessionBreakdown } from '../../services/financeRepository';
import type { CashSession, Payment } from '../../types/domain';

interface ClosedSessionsHistoryProps {
  sessions: CashSession[];
  payments: Payment[];
}

/** Historique des sessions clôturées avec écart de caisse calculé. */
export function ClosedSessionsHistory({ sessions, payments }: ClosedSessionsHistoryProps) {
  return (
  <section className="lg:col-span-7 p-5 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 space-y-3">
    <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
      Sessions clôturées ({sessions.length})
    </h3>
    <div className="divide-y divide-slate-200/80 dark:divide-slate-800/80 text-xs">
      {sessions.slice(0, 6).map((cs) => {
        const b = getCashSessionBreakdown(cs, payments);
        const expected =
          typeof cs.expectedCashXof === 'number' ? cs.expectedCashXof : b.expectedCashXof;
        const variance =
          typeof cs.varianceXof === 'number'
            ? cs.varianceXof
            : typeof cs.closingAmountXof === 'number'
              ? cs.closingAmountXof - expected
              : null;

        const varianceClass =
          variance === null
            ? 'text-slate-500'
            : variance === 0
              ? 'text-emerald-600 dark:text-emerald-400'
              : variance > 0
                ? 'text-amber-600 dark:text-amber-400'
                : 'text-rose-600 dark:text-rose-400';

        return (
          <div key={cs.id} className="py-3 flex items-start justify-between gap-3">
            <div className="min-w-0 space-y-0.5">
              <p className="font-medium text-slate-900 dark:text-white truncate">
                {formatDateTime(cs.openedAtMs)} → {formatDateTime(cs.closedAtMs)}
              </p>
              <p className="text-slate-500 dark:text-slate-400">
                {b.paymentCount} paiement(s) · Espèces {formatXof(b.cashXof)} · Hors tiroir{' '}
                {formatXof(b.nonCashXof)}
              </p>
              <p className="text-slate-500 dark:text-slate-400">
                Ouvert par {cs.openedByName}
                {cs.closedByName ? ` · Clôturé par ${cs.closedByName}` : ''}
              </p>
            </div>
            <div className="text-right shrink-0 space-y-0.5">
              <p className="font-mono tabular-nums font-semibold text-emerald-600 dark:text-emerald-400">
                {formatXof(b.totalCollectedXof)}
              </p>
              {variance !== null && (
                <p className={`font-mono tabular-nums font-medium ${varianceClass}`}>
                  Écart : {variance === 0 ? '0 FCFA' : variance > 0 ? `+${formatXof(variance)}` : `-${formatXof(Math.abs(variance))}`}
                </p>
              )}
            </div>
          </div>
        );
      })}
      {sessions.length === 0 && (
        <p className="py-4 text-slate-500 text-center">Aucune session clôturée.</p>
      )}
    </div>
  </section>
  );
}
