import { Download } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useStationData } from '../../context/StationDataContext';
import { exportToCsv } from '../../lib/csvExport';
import { formatDateTime } from '../../lib/format';

export function AuditLogsTab({ onToast }: { onToast: (msg: string) => void }) {
  const { role } = useAuth();
  const { station, auditLogs, washOrders, customers, payments } = useStationData();

  const exportOrders = () => {
    exportToCsv(
      `tickets_${station?.name || 'lavoflow'}.csv`,
      ['Ticket', 'Statut', 'Paiement', 'Véhicule', 'Plaque', 'Client', 'Total FCFA', 'Payé FCFA', 'Arrivée'],
      washOrders.map((o) => [
        o.ticketNumber,
        o.status,
        o.paymentStatus,
        o.vehicleLabel,
        o.registrationNumber || '',
        o.customerName || '',
        o.totalXof,
        o.amountPaidXof,
        formatDateTime(o.arrivalAtMs),
      ]),
    );
    onToast('Export CSV des tickets généré.');
  };

  const exportCustomers = () => {
    exportToCsv(
      `clients_${station?.name || 'lavoflow'}.csv`,
      ['Prénom', 'Nom', 'Téléphone', 'E-mail', 'Visites'],
      customers.map((c) => [c.firstName, c.lastName || '', c.phone || '', c.email || '', c.visitCount]),
    );
    onToast('Export CSV des clients généré.');
  };

  const exportPayments = () => {
    exportToCsv(
      `paiements_${station?.name || 'lavoflow'}.csv`,
      ['Reçu', 'Ticket', 'Méthode', 'Montant FCFA', 'Référence', 'Caissier', 'Date'],
      payments.map((p) => [
        p.receiptNumber,
        p.ticketNumber,
        p.paymentMethod,
        p.amountXof,
        p.reference || '',
        p.receivedByName,
        formatDateTime(p.paidAtMs),
      ]),
    );
    onToast('Export CSV des encaissements généré.');
  };

  return (
    <div className="space-y-5 max-w-4xl">
      <div className="p-5 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 space-y-3">
        <h3 className="font-display text-base font-semibold">Exports de données (CSV / Excel)</h3>
        <p className="text-xs text-slate-500">
          Téléchargez à tout moment les données de votre station au format CSV compatible Excel.
        </p>
        <div className="flex flex-wrap gap-2.5 pt-1">
          <button
            type="button"
            onClick={exportOrders}
            className="min-h-[40px] px-4 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold inline-flex items-center gap-2 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Tickets ({washOrders.length})</span>
          </button>
          <button
            type="button"
            onClick={exportCustomers}
            className="min-h-[40px] px-4 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold inline-flex items-center gap-2 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Clients ({customers.length})</span>
          </button>
          <button
            type="button"
            onClick={exportPayments}
            className="min-h-[40px] px-4 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold inline-flex items-center gap-2 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Paiements ({payments.length})</span>
          </button>
        </div>
      </div>

      <div className="p-5 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-display text-base font-semibold">Journal d’audit</h3>
          <span className="text-xs font-mono tabular-nums text-slate-500">
            {auditLogs.length} entrée(s)
          </span>
        </div>
        {role !== 'OWNER' && role !== 'MANAGER' ? (
          <p className="text-xs text-slate-500">Réservé au propriétaire et au gérant.</p>
        ) : auditLogs.length === 0 ? (
          <p className="text-xs text-slate-500">Aucune action sensible journalisée pour l’instant.</p>
        ) : (
          <div className="divide-y divide-slate-200/80 dark:divide-slate-800 text-xs">
            {auditLogs.map((log) => (
              <div key={log.id} className="py-3 flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-medium text-slate-900 dark:text-slate-100">{log.summary}</p>
                  <p className="text-slate-500 mt-0.5">
                    {log.category} · {log.actorName}
                  </p>
                </div>
                <span className="font-mono text-[11px] text-slate-400 shrink-0 tabular-nums">
                  {formatDateTime(log.createdAtMs)}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
