import { UserCheck } from 'lucide-react';
import type { StationManager } from '../../types/domain';

interface ManagerProfileSelectorProps {
  activeManagers: StationManager[];
  selectedManagerId: string;
  onSelect: (managerId: string) => void;
}

/** Sélecteur de profil gérant optionnel ('' = détection automatique par le PIN). */
export function ManagerProfileSelector({
  activeManagers,
  selectedManagerId,
  onSelect,
}: ManagerProfileSelectorProps) {
  return (
    <div className="space-y-1.5">
      <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
        Profil (optionnel)
      </p>
      <div className="flex flex-wrap gap-1.5">
        <button
          type="button"
          onClick={() => onSelect('')}
          className={`min-h-[36px] px-3 rounded-xl text-xs font-medium border cursor-pointer transition-colors ${
            selectedManagerId === ''
              ? 'border-sky-500 bg-sky-500/12 text-sky-700 dark:text-sky-300'
              : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          Auto (tous)
        </button>
        {activeManagers.map((mgr) => (
          <button
            key={mgr.id}
            type="button"
            onClick={() => onSelect(mgr.id)}
            className={`min-h-[36px] px-3 rounded-xl text-xs font-medium border inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
              selectedManagerId === mgr.id
                ? 'border-sky-500 bg-sky-500/12 text-sky-700 dark:text-sky-300'
                : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <UserCheck className="w-3.5 h-3.5" />
            <span>{mgr.displayName}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
