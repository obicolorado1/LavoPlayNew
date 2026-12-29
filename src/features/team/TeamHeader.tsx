import { Plus } from 'lucide-react';

export type TeamSection = 'washers' | 'managers' | 'access';

interface TeamHeaderProps {
  availableCount: number;
  busyCount: number;
  activeCount: number;
  maxEmployees: number;
  showAddButton: boolean;
  onCreate: () => void;
  section: TeamSection;
  isOwnerSession: boolean;
  onSelectSection: (section: TeamSection) => void;
}

/** En-tête Équipe & accès : compteurs, quota et onglets de section. */
export function TeamHeader({
  availableCount,
  busyCount,
  activeCount,
  maxEmployees,
  showAddButton,
  onCreate,
  section,
  isOwnerSession,
  onSelectSection,
}: TeamHeaderProps) {
  return (
    <>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            Équipe &amp; accès
          </h2>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            {availableCount} disponible(s) ·{' '}
            {busyCount} en mission · quota{' '}
            <span className="font-mono tabular-nums">{activeCount}/{maxEmployees}</span>
          </p>
        </div>
        {showAddButton && (
          <button
            type="button"
            onClick={onCreate}
            className="min-h-[42px] px-4 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-sm font-medium inline-flex items-center gap-2 self-start sm:self-auto whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Ajouter un laveur</span>
          </button>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={() => onSelectSection('washers')}
          className={`min-h-[38px] px-4 rounded-xl text-xs font-medium cursor-pointer ${
            section === 'washers'
              ? 'bg-slate-900 dark:bg-sky-600 text-white'
              : 'bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
          }`}
        >
          Laveurs &amp; compétences
        </button>
        {isOwnerSession && (
          <button
            type="button"
            onClick={() => onSelectSection('managers')}
            className={`min-h-[38px] px-4 rounded-xl text-xs font-medium cursor-pointer ${
              section === 'managers'
                ? 'bg-slate-900 dark:bg-sky-600 text-white'
                : 'bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
            }`}
          >
            Gérants (PIN)
          </button>
        )}
        {isOwnerSession && (
          <button
            type="button"
            onClick={() => onSelectSection('access')}
            className={`min-h-[38px] px-4 rounded-xl text-xs font-medium cursor-pointer ${
              section === 'access'
                ? 'bg-slate-900 dark:bg-sky-600 text-white'
                : 'bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
            }`}
          >
            Accès &amp; rôles (SaaS)
          </button>
        )}
      </div>
    </>
  );
}
