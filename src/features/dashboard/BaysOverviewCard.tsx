import { motion } from 'motion/react';
import type { NavTabId } from '../../components/layout/NavConfig';
import { formatElapsedSince } from '../../lib/format';
import { slideUp } from '../../lib/motion';
import { BAY_STATUS_META } from '../../services/washWorkflowService';
import type { Bay } from '../../types/domain';

interface BaysOverviewCardProps {
  bays: Bay[];
  nowMs: number;
  onNavigate: (tab: NavTabId) => void;
  onOpenOrder: (orderId: string) => void;
}

/** État des baies (6 premières) : véhicule courant ou gabarit, statut et chrono. */
export function BaysOverviewCard({ bays, nowMs, onNavigate, onOpenOrder }: BaysOverviewCardProps) {
  return (
      <motion.section
        variants={slideUp}
        className="lg:col-span-7 p-5 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800"
      >
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
          <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            État des baies
          </h3>
          <button
            type="button"
            onClick={() => onNavigate('bays')}
            className="text-xs font-medium text-sky-600 dark:text-sky-400 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            Voir le plan
          </button>
        </div>
        {bays.length === 0 ? (
          <p className="py-8 text-sm text-slate-500 dark:text-slate-400 text-center">
            Aucune baie configurée. Ajoutez vos baies dans les paramètres.
          </p>
        ) : (
          <div className="divide-y divide-slate-200/80 dark:divide-slate-800/80">
            {bays.slice(0, 6).map((bay) => {
              const meta = BAY_STATUS_META[bay.status];
              return (
                <button
                  key={bay.id}
                  type="button"
                  onClick={() =>
                    bay.currentWashOrderId ? onOpenOrder(bay.currentWashOrderId) : onNavigate('bays')
                  }
                  className="w-full py-3.5 flex items-center justify-between gap-4 text-left hover:bg-slate-50 dark:hover:bg-slate-800/40 -mx-2 px-2 rounded-lg transition-colors cursor-pointer"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                      {bay.name}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 truncate">
                      {bay.currentVehicleLabel
                        ? `${bay.currentTicketNumber} · ${bay.currentVehicleLabel}`
                        : `Gabarit max ${bay.vehicleSizeLimit} · ${bay.equipmentLabel || 'Standard'}`}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className={`text-xs font-semibold ${meta.textClass}`}>{meta.label}</p>
                    {bay.startedAtMs ? (
                      <p className="mt-0.5 text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                        {formatElapsedSince(bay.startedAtMs, nowMs)}
                      </p>
                    ) : null}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </motion.section>
  );
}
