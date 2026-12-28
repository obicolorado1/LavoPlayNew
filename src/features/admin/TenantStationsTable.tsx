import { Search } from 'lucide-react';
import { formatDateTime } from '../../lib/format';
import { getMonthlyOrderCount, SUBSCRIPTION_STATUS_META } from '../../lib/saasPlans';
import type { BillingCycle, PlanId, Station } from '../../types/domain';

interface TenantStationsTableProps {
  stations: Station[];
  search: string;
  onSearchChange: (value: string) => void;
  busyId: string;
  onChangePlan: (station: Station, planId: PlanId, cycle: BillingCycle) => void;
  onExtendTrial: (station: Station) => void;
  onToggleSuspend: (station: Station) => void;
}

/** Stations clientes filtrables : plan, prolongation d'essai et suspension. */
export function TenantStationsTable({
  stations,
  search,
  onSearchChange,
  busyId,
  onChangePlan,
  onExtendTrial,
  onToggleSuspend,
}: TenantStationsTableProps) {
  return (
    <div className="p-5 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h3 className="font-display text-base font-semibold">
          Stations clientes ({stations.length})
        </h3>
        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Rechercher station ou ville…"
            className="w-full min-h-[38px] pl-9 pr-3 rounded-xl bg-slate-50 dark:bg-[#090D14] border border-slate-200 dark:border-slate-700 text-xs"
          />
        </div>
      </div>

      <div className="divide-y divide-slate-200/80 dark:divide-slate-800 text-xs">
        {stations.map((st) => {
          const status = st.subscriptionStatus ?? 'TRIALING';
          const meta = SUBSCRIPTION_STATUS_META[status];
          return (
            <div key={st.id} className="py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <p className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                    {st.name}
                  </p>
                  <span className={`font-semibold ${meta.colorClass}`}>{meta.label}</span>
                </div>
                <p className="text-slate-500 mt-0.5">
                  {st.city || 'Abidjan'} · {st.commune || '—'} · Tickets mois :{' '}
                  <span className="font-mono tabular-nums">
                    {getMonthlyOrderCount(st)} / {st.maxOrdersPerMonth ?? 250}
                  </span>{' '}
                  · Créée le {formatDateTime(st.createdAtMs)}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <select
                  value={st.planId ?? 'FREE_TRIAL'}
                  disabled={busyId === st.id}
                  onChange={(e) =>
                    void onChangePlan(
                      st,
                      e.target.value as PlanId,
                      st.billingCycle ?? 'MONTHLY',
                    )
                  }
                  className="min-h-[34px] px-2.5 rounded-lg bg-slate-50 dark:bg-[#090D14] border border-slate-200 dark:border-slate-700 text-xs"
                >
                  <option value="FREE_TRIAL">Essai gratuit</option>
                  <option value="STARTER">Starter</option>
                  <option value="PRO">Pro</option>
                  <option value="ENTERPRISE">Entreprise</option>
                </select>
                <button
                  type="button"
                  disabled={busyId === st.id}
                  onClick={() => void onExtendTrial(st)}
                  className="min-h-[34px] px-3 rounded-lg border border-slate-300 dark:border-slate-700 font-medium cursor-pointer"
                >
                  +14j essai
                </button>
                <button
                  type="button"
                  disabled={busyId === st.id}
                  onClick={() => void onToggleSuspend(st)}
                  className={`min-h-[34px] px-3 rounded-lg font-semibold border cursor-pointer ${
                    status === 'SUSPENDED'
                      ? 'border-emerald-500/40 text-emerald-500'
                      : 'border-rose-500/40 text-rose-500'
                  }`}
                >
                  {status === 'SUSPENDED' ? 'Réactiver' : 'Suspendre'}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
