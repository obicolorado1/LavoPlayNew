import { motion } from 'motion/react';
import { formatXof } from '../../lib/format';
import { slideUp } from '../../lib/motion';
import type { WashOrder } from '../../types/domain';

interface ReadyVehiclesCardProps {
  readyOrders: WashOrder[];
  readyCount: number;
  onOpenOrder: (orderId: string) => void;
}

/** Véhicules prêts à la restitution (4 premiers) avec statut de paiement. */
export function ReadyVehiclesCard({ readyOrders, readyCount, onOpenOrder }: ReadyVehiclesCardProps) {
  return (
      <motion.section
        variants={slideUp}
        className="lg:col-span-6 p-5 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800"
      >
        <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
          <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Véhicules prêts
          </h3>
          <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
            {readyCount}
          </span>
        </div>
        <div className="divide-y divide-slate-200/80 dark:divide-slate-800/80">
          {readyOrders.map((ord) => (
            <button
              key={ord.id}
              type="button"
              onClick={() => onOpenOrder(ord.id)}
              className="w-full py-3 flex items-center justify-between gap-3 text-left hover:bg-slate-50 dark:hover:bg-slate-800/40 -mx-2 px-2 rounded-lg cursor-pointer"
            >
              <div className="min-w-0">
                <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                  {ord.vehicleLabel}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                  {ord.ticketNumber} · {ord.registrationNumber || 'Sans plaque'}
                </p>
              </div>
              <div className="text-right shrink-0">
                <p className="text-xs font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                  {formatXof(ord.totalXof)}
                </p>
                <p
                  className={`text-xs ${
                    ord.paymentStatus === 'PAID'
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-rose-600 dark:text-rose-400'
                  }`}
                >
                  {ord.paymentStatus === 'PAID' ? 'Payé' : 'À encaisser'}
                </p>
              </div>
            </button>
          ))}
          {readyOrders.length === 0 && (
            <p className="py-6 text-sm text-slate-500 dark:text-slate-400 text-center">
              Aucun véhicule en attente de restitution.
            </p>
          )}
        </div>
      </motion.section>
  );
}
