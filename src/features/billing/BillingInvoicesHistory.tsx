import { FileText } from 'lucide-react';
import { useStationData } from '../../context/StationDataContext';
import { exportToCsv } from '../../lib/csvExport';
import { formatDateTime, formatXof } from '../../lib/format';
import { SAAS_PLANS } from '../../lib/saasPlans';

/** Historique des factures SaaS émises, avec export CSV. */
export function BillingInvoicesHistory() {
  const { station, invoices } = useStationData();

  const handleExportInvoices = () => {
    exportToCsv(
      `factures_${station?.name || 'lavoflow'}.csv`,
      ['Numéro', 'Plan', 'Cycle', 'Montant FCFA', 'Canal', 'Référence', 'Statut', 'Émise le'],
      invoices.map((i) => [
        i.invoiceNumber,
        i.planId,
        i.billingCycle,
        i.amountXof,
        i.paymentChannel,
        i.paymentReference,
        i.status,
        formatDateTime(i.issuedAtMs),
      ]),
    );
  };

  return (
    <div className="p-5 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 space-y-3">
      <div className="flex items-center justify-between gap-3">
        <h3 className="font-display text-base font-semibold flex items-center gap-2">
          <FileText className="w-4 h-4 text-sky-500" />
          <span>Historique des factures</span>
        </h3>
        {invoices.length > 0 && (
          <button
            type="button"
            onClick={handleExportInvoices}
            className="text-xs font-semibold text-sky-600 dark:text-sky-400 hover:underline cursor-pointer"
          >
            Exporter CSV
          </button>
        )}
      </div>
      {invoices.length === 0 ? (
        <p className="text-xs text-slate-500">Aucune facture émise pour le moment.</p>
      ) : (
        <div className="divide-y divide-slate-200/80 dark:divide-slate-800 text-xs">
          {invoices.map((inv) => (
            <div key={inv.id} className="py-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="font-mono font-semibold text-slate-900 dark:text-white">
                  {inv.invoiceNumber}
                </p>
                <p className="text-slate-500">
                  {SAAS_PLANS[inv.planId]?.name} · {formatDateTime(inv.issuedAtMs)}
                </p>
              </div>
              <div className="text-right">
                <p className="font-mono font-semibold tabular-nums">{formatXof(inv.amountXof)}</p>
                <p className="text-emerald-500 font-medium">Payée</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
