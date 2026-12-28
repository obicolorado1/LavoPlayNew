import { motion } from 'motion/react';
import type { NavTabId } from '../../components/layout/NavConfig';
import { formatShortXof, formatXof } from '../../lib/format';
import { slideUp } from '../../lib/motion';

interface DashboardKpiGridProps {
  todayRevenue: number;
  todayCount: number;
  waitingCount: number;
  activeCount: number;
  readyCount: number;
  freeBays: number;
  onNavigate: (tab: NavTabId) => void;
}

/** Grille des indicateurs du jour, chaque carte navigue vers son onglet. */
export function DashboardKpiGrid({
  todayRevenue,
  todayCount,
  waitingCount,
  activeCount,
  readyCount,
  freeBays,
  onNavigate,
}: DashboardKpiGridProps) {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 lg:gap-4">
      {[
        { label: 'Recettes du jour', value: formatShortXof(todayRevenue), full: formatXof(todayRevenue), tab: 'cash' as NavTabId },
        { label: 'En attente', value: String(waitingCount), full: `${todayCount} véhicule(s) aujourd’hui`, tab: 'queue' as NavTabId },
        { label: 'En cours', value: String(activeCount), full: `${freeBays} baie(s) libre(s)`, tab: 'bays' as NavTabId },
        { label: 'Prêts à livrer', value: String(readyCount), full: 'En attente de retrait', tab: 'queue' as NavTabId },
      ].map((kpi) => (
        <motion.button
          key={kpi.label}
          variants={slideUp}
          type="button"
          onClick={() => onNavigate(kpi.tab)}
          className="text-left p-4 lg:p-5 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 hover:border-sky-500/40 transition-colors cursor-pointer"
        >
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{kpi.label}</p>
          <p className="mt-2 font-mono text-2xl lg:text-3xl font-semibold tabular-nums text-slate-900 dark:text-white">
            {kpi.value}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 truncate">{kpi.full}</p>
        </motion.button>
      ))}
    </div>
  );
}
