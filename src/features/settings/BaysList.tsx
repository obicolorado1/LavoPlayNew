import { Pencil } from 'lucide-react';
import type { Bay } from '../../types/domain';

interface BaysListProps {
  bays: Bay[];
  onEdit: (bay: Bay) => void;
}

/** Liste des baies configurées avec accès rapide à l'édition. */
export function BaysList({ bays, onEdit }: BaysListProps) {
  return (
    <div className="divide-y divide-slate-200/80 dark:divide-slate-800/80 text-sm">
      {bays.map((b) => (
        <div key={b.id} className="py-3 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className={`font-medium truncate ${b.isActive ? '' : 'line-through opacity-50'}`}>
              {b.name}
            </p>
            <p className="text-xs text-slate-500 truncate">
              {b.code} · Max {b.vehicleSizeLimit} · {b.equipmentLabel || 'Standard'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onEdit(b)}
            aria-label={`Modifier ${b.name}`}
            className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-sky-500 cursor-pointer shrink-0"
          >
            <Pencil className="w-3.5 h-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
}
