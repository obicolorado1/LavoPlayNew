import { formatXof } from '../../lib/format';

export interface AdminMetrics {
  total: number;
  active: number;
  trialing: number;
  suspended: number;
  mrr: number;
  totalOrders: number;
  pendingReqs: number;
}

/** Indicateurs globaux SaaS : MRR, stations, tickets du mois, demandes en attente. */
export function AdminKpis({ metrics }: { metrics: AdminMetrics }) {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 lg:gap-4">
      <div className="p-4 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800">
        <p className="text-xs text-slate-500">MRR estimé</p>
        <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-sky-600 dark:text-sky-400">
          {formatXof(metrics.mrr)}
        </p>
      </div>
      <div className="p-4 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800">
        <p className="text-xs text-slate-500">Stations totales</p>
        <p className="mt-1 font-mono text-2xl font-bold tabular-nums">
          {metrics.total}
        </p>
        <p className="text-[11px] text-slate-500">
          {metrics.active} actives · {metrics.trialing} essai
        </p>
      </div>
      <div className="p-4 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800">
        <p className="text-xs text-slate-500">Tickets ce mois</p>
        <p className="mt-1 font-mono text-2xl font-bold tabular-nums">
          {metrics.totalOrders}
        </p>
      </div>
      <div className="p-4 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800">
        <p className="text-xs text-slate-500">Demandes en attente</p>
        <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-amber-500">
          {metrics.pendingReqs}
        </p>
      </div>
    </div>
  );
}
