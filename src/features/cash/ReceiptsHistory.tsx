import { formatDateTime, formatXof } from '../../lib/format';
import { PAYMENT_METHOD_LABEL } from '../../services/washWorkflowService';
import type { Payment } from '../../types/domain';

interface ReceiptsHistoryProps {
  payments: Payment[];
  onPreview: (payment: Payment) => void;
}

/** Historique des encaissements (aperçu reçu au clic). */
export function ReceiptsHistory({ payments, onPreview }: ReceiptsHistoryProps) {
  return (
  <section className="lg:col-span-6 p-5 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800">
    <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white pb-3 border-b border-slate-200 dark:border-slate-800">
      Historique des reçus ({payments.length})
    </h3>
    <div className="divide-y divide-slate-200/80 dark:divide-slate-800/80">
      {payments.slice(0, 20).map((pay) => (
        <button
          key={pay.id}
          type="button"
          onClick={() => onPreview(pay)}
          className="w-full py-3 flex items-center justify-between gap-3 text-left hover:bg-slate-50 dark:hover:bg-slate-800/40 -mx-2 px-2 rounded-lg cursor-pointer"
        >
          <div className="min-w-0">
            <p className="text-sm font-mono font-medium text-slate-900 dark:text-white">
              {pay.receiptNumber} · {pay.ticketNumber}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {PAYMENT_METHOD_LABEL[pay.paymentMethod]} · {formatDateTime(pay.paidAtMs)}
            </p>
          </div>
          <span className="text-sm font-mono tabular-nums font-semibold text-emerald-600 dark:text-emerald-400 shrink-0">
            {formatXof(pay.amountXof)}
          </span>
        </button>
      ))}
      {payments.length === 0 && (
        <p className="py-8 text-sm text-slate-500 text-center">
          Aucun paiement enregistré pour l’instant.
        </p>
      )}
    </div>
  </section>
  );
}
