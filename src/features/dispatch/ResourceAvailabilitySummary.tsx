import { BAY_STATUS_META, EMPLOYEE_STATUS_META } from '../../services/washWorkflowService';
import type { Bay, Employee } from '../../types/domain';

interface ResourceAvailabilitySummaryProps {
  bays: Bay[];
  employees: Employee[];
}

/** Zone B (bas) : disponibilité en temps réel des baies et des laveurs. */
export function ResourceAvailabilitySummary({ bays, employees }: ResourceAvailabilitySummaryProps) {
  return (
    <div className="grid sm:grid-cols-2 gap-4">
      <div className="p-4 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800">
        <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 pb-2 border-b border-slate-200 dark:border-slate-800">
          Baies
        </p>
        <div className="divide-y divide-slate-100 dark:divide-slate-800/70">
          {bays.map((b) => (
            <div key={b.id} className="py-2.5 flex items-center justify-between gap-2 text-xs">
              <span className="font-medium text-slate-800 dark:text-slate-200 truncate">
                {b.name}
              </span>
              <span className={`font-semibold shrink-0 ${BAY_STATUS_META[b.status].textClass}`}>
                {BAY_STATUS_META[b.status].label}
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="p-4 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800">
        <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 pb-2 border-b border-slate-200 dark:border-slate-800">
          Laveurs
        </p>
        <div className="divide-y divide-slate-100 dark:divide-slate-800/70">
          {employees.map((e) => (
            <div key={e.id} className="py-2.5 flex items-center justify-between gap-2 text-xs">
              <span className="font-medium text-slate-800 dark:text-slate-200 truncate">
                {e.firstName} {e.lastName}
              </span>
              <span className={`font-semibold shrink-0 ${EMPLOYEE_STATUS_META[e.status].textClass}`}>
                {EMPLOYEE_STATUS_META[e.status].label}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
