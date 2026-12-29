import { Check, X } from 'lucide-react';
import { formatXof } from '../../lib/format';
import { SAAS_PLANS } from '../../lib/saasPlans';
import type { BillingRequest } from '../../types/domain';

interface PendingRequestsQueueProps {
  requests: BillingRequest[];
  busyId: string;
  onApprove: (req: BillingRequest) => void;
  onReject: (req: BillingRequest) => void;
}

/** Demandes d'abonnement en attente de validation (activation ou refus). */
export function PendingRequestsQueue({ requests, busyId, onApprove, onReject }: PendingRequestsQueueProps) {
  return (
    <div className="p-5 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 space-y-3">
      <h3 className="font-display text-base font-semibold">
        Demandes d’abonnement à valider ({requests.length})
      </h3>
      {requests.length === 0 ? (
        <p className="text-xs text-slate-500">Aucune demande en attente.</p>
      ) : (
        <div className="divide-y divide-slate-200/80 dark:divide-slate-800 text-xs">
          {requests.map((req) => (
            <div key={req.id} className="py-3.5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-semibold text-sm text-slate-900 dark:text-white">
                  {req.stationName} → {SAAS_PLANS[req.targetPlanId].name} ({req.billingCycle})
                </p>
                <p className="text-slate-500">
                  {formatXof(req.amountXof)} · {req.paymentChannel} · Réf{' '}
                  <span className="font-mono">{req.paymentReference}</span> · {req.requestedByName}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={busyId === req.id}
                  onClick={() => void onApprove(req)}
                  className="min-h-[36px] px-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Valider &amp; activer</span>
                </button>
                <button
                  type="button"
                  disabled={busyId === req.id}
                  onClick={() => void onReject(req)}
                  className="min-h-[36px] px-3 rounded-lg border border-rose-500/40 text-rose-500 font-semibold inline-flex items-center gap-1 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Refuser</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
