import type { Customer } from '../../types/domain';

interface CustomersListProps {
  customers: Customer[];
  selectedId: string | null;
  onSelect: (customerId: string) => void;
  onEdit: (customer: Customer) => void;
}

/** Liste filtrable des fiches clients (sélection et édition rapide). */
export function CustomersList({ customers, selectedId, onSelect, onEdit }: CustomersListProps) {
  return (
    <div className="lg:col-span-7 divide-y divide-slate-200 dark:divide-slate-800 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 overflow-hidden">
      {customers.map((c) => {
        const active = selectedId === c.id;
        return (
          <div
            key={c.id}
            onClick={() => onSelect(c.id)}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => e.key === 'Enter' && onSelect(c.id)}
            className={`p-4 flex items-center justify-between gap-3 cursor-pointer transition-colors ${
              active
                ? 'bg-sky-500/10'
                : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
            }`}
          >
            <div className="min-w-0">
              <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                {c.firstName} {c.lastName || ''}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                {c.phone || 'Sans téléphone'} · {c.visitCount} passage(s)
              </p>
            </div>
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); onEdit(c); }}
              className="text-xs font-medium text-sky-600 dark:text-sky-400 hover:underline shrink-0 cursor-pointer"
            >
              Modifier
            </button>
          </div>
        );
      })}
      {customers.length === 0 && (
        <p className="p-8 text-sm text-slate-500 text-center">Aucun client trouvé.</p>
      )}
    </div>
  );
}
