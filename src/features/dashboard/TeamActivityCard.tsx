import { motion } from 'motion/react';
import type { NavTabId } from '../../components/layout/NavConfig';
import { getDayKey, getEmployeeCompletedToday } from '../../lib/format';
import { slideUp } from '../../lib/motion';
import { EMPLOYEE_STATUS_META } from '../../services/washWorkflowService';
import type { Employee } from '../../types/domain';

interface TeamActivityCardProps {
  employees: Employee[];
  nowMs: number;
  onNavigate: (tab: NavTabId) => void;
}

/** Équipe active (6 premiers) : compétences, lavages terminés du jour, statut. */
export function TeamActivityCard({ employees, nowMs, onNavigate }: TeamActivityCardProps) {
  return (
      <motion.section
        variants={slideUp}
        className="lg:col-span-6 p-5 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800"
      >
        <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
          <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Équipe active
          </h3>
          <button
            type="button"
            onClick={() => onNavigate('team')}
            className="text-xs font-medium text-sky-600 dark:text-sky-400 hover:underline cursor-pointer"
          >
            Gérer l’équipe
          </button>
        </div>
        <div className="divide-y divide-slate-200/80 dark:divide-slate-800/80">
          {employees.slice(0, 6).map((emp) => {
            const meta = EMPLOYEE_STATUS_META[emp.status];
            return (
              <div key={emp.id} className="py-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                    {emp.firstName} {emp.lastName}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {emp.skillServiceIds.length} compétence(s) ·{' '}
                    {getEmployeeCompletedToday(emp, getDayKey(nowMs))} terminé(s)
                  </p>
                </div>
                <span className={`text-xs font-semibold shrink-0 ${meta.textClass}`}>
                  {meta.label}
                </span>
              </div>
            );
          })}
          {employees.length === 0 && (
            <p className="py-6 text-sm text-slate-500 dark:text-slate-400 text-center">
              Aucun laveur enregistré.
            </p>
          )}
        </div>
      </motion.section>
  );
}
