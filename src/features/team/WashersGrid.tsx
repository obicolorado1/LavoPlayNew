import { getEmployeeCompletedToday } from '../../lib/format';
import { EMPLOYEE_STATUS_META } from '../../services/washWorkflowService';
import type { Employee, EmployeeStatus, ServiceItem } from '../../types/domain';

interface WashersGridProps {
  employees: Employee[];
  services: ServiceItem[];
  onEdit: (employee: Employee) => void;
  onStatus: (employee: Employee, status: EmployeeStatus) => void;
}

/** Cartes des laveurs : photo/initiales, compétences, statut et actions rapides. */
export function WashersGrid({ employees, services, onEdit, onStatus }: WashersGridProps) {
  return (
    <div className="grid md:grid-cols-2 gap-4">
      {employees.map((emp) => {
        const meta = EMPLOYEE_STATUS_META[emp.status];
        const skillNames = emp.skillServiceIds
          .map((sid) => services.find((s) => s.id === sid)?.name)
          .filter(Boolean);
        return (
          <div
            key={emp.id}
            className="p-4 lg:p-5 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 space-y-3"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                {emp.photoUrl ? (
                  <img
                    src={emp.photoUrl}
                    alt=""
                    className="h-10 w-10 rounded-full object-cover shrink-0"
                  />
                ) : (
                  <span className="h-10 w-10 rounded-full bg-sky-500/15 text-sky-600 dark:text-sky-400 inline-flex items-center justify-center text-xs font-bold shrink-0">
                    {emp.firstName.charAt(0)}
                    {emp.lastName.charAt(0)}
                  </span>
                )}
                <div className="min-w-0">
                <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white truncate">
                  {emp.firstName} {emp.lastName}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {emp.phone || 'Sans téléphone'} · {getEmployeeCompletedToday(emp)} lavage(s) aujourd’hui
                </p>
                </div>
              </div>
              <span className={`text-xs font-semibold shrink-0 ${meta.textClass}`}>
                {meta.label}
              </span>
            </div>

            <div className="text-xs text-slate-600 dark:text-slate-300">
              <span className="text-slate-500 dark:text-slate-400">Compétences : </span>
              {skillNames.length > 0 ? skillNames.join(' · ') : 'Aucune compétence assignée'}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100 dark:border-slate-800/80">
              <div className="flex gap-1.5">
                {(['AVAILABLE', 'BREAK', 'ABSENT'] as EmployeeStatus[]).map((st) => (
                  <button
                    key={st}
                    type="button"
                    disabled={emp.status === 'BUSY' && st === 'AVAILABLE'}
                    onClick={() => void onStatus(emp, st)}
                    className={`min-h-[34px] px-2.5 rounded-lg text-[11px] font-medium border cursor-pointer disabled:opacity-40 ${
                      emp.status === st
                        ? 'border-sky-500 bg-sky-500/10 text-sky-600 dark:text-sky-300'
                        : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {EMPLOYEE_STATUS_META[st].label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => onEdit(emp)}
                className="text-xs font-medium text-sky-600 dark:text-sky-400 hover:underline cursor-pointer"
              >
                Modifier
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
