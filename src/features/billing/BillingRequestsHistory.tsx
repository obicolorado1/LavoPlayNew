import { Receipt } from 'lucide-react';
import { formatDateTime, formatXof } from '../../lib/format';
import { SAAS_PLANS } from '../../lib/saasPlans';
import type { BillingRequest } from '../../types/domain';

const CHANNEL_LABEL: Record<BillingRequest['paymentChannel'], string> = {
  WAVE: 'Wave',
  ORANGE_MONEY: 'Orange Money',
  MTN_MOMO: 'MTN MoMo',
  CARD: 'Carte bancaire',
  BANK_TRANSFER: 'Virement bancaire',
};

/** Demandes d'activation récentes et leur statut de vérification. */
export function BillingRequestsHistory({ requests }: { requests: BillingRequest[] }) {
  if (requests.length === 0) return null;

  return (
      <div className="p-5 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 space-y-3">
        <h3 className="font-display text-base font-semibold flex items-center gap-2">
          <Receipt className="w-4 h-4 text-sky-500" />
          <span>Demandes d’activation récentes</span>
        </h3>
        <div className="divide-y divide-slate-200/80 dark:divide-slate-800 text-xs">
          {requests.map((r) => (
            <div key={r.id} className="py-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="font-semibold text-slate-900 dark:text-white">
                  {SAAS_PLANS[r.targetPlanId].name} ({r.billingCycle === 'YEARLY' ? 'Annuel' : 'Mensuel'}) ·{' '}
                  <span className="font-mono tabular-nums">{formatXof(r.amountXof)}</span>
                </p>
                <p className="text-slate-500">
                  {CHANNEL_LABEL[r.paymentChannel]} · Réf {r.paymentReference} · {formatDateTime(r.createdAtMs)}
                </p>
                {r.adminNote && <p className="mt-0.5 text-slate-400 italic">{r.adminNote}</p>}
              </div>
              <span
                className={`font-semibold ${
                  r.status === 'APPROVED'
                    ? 'text-emerald-500'
                    : r.status === 'REJECTED'
                      ? 'text-rose-500'
                      : 'text-amber-500'
                }`}
              >
                {r.status === 'APPROVED'
                  ? 'Activé'
                  : r.status === 'REJECTED'
                    ? 'Refusé'
                    : 'En vérification'}
              </span>
            </div>
          ))}
        </div>
      </div>
  );
}
