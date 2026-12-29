import { Pencil, Plus } from 'lucide-react';
import { useStationData } from '../../context/StationDataContext';
import { formatXof } from '../../lib/format';
import type { ServicePackage } from '../../types/domain';

interface PackagesSectionProps {
  onCreate: () => void;
  onEdit: (pkg: ServicePackage) => void;
}

/** Forfaits & packs combinés configurés pour la station. */
export function PackagesSection({ onCreate, onEdit }: PackagesSectionProps) {
  const { packages, services } = useStationData();

  return (
    <section className="p-5 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 space-y-3">
      <div className="flex items-center justify-between gap-3">
        <h3 className="font-display text-base font-semibold">Forfaits &amp; packs combinés</h3>
        <button
          type="button"
          onClick={onCreate}
          className="min-h-[38px] px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          <span>Forfait</span>
        </button>
      </div>
      <div className="divide-y divide-slate-200/80 dark:divide-slate-800/80 text-sm">
        {packages.map((p) => (
          <div key={p.id} className="py-3 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className={`font-medium truncate ${p.isActive ? '' : 'line-through opacity-50'}`}>
                {p.name}
              </p>
              <p className="text-xs text-slate-500 truncate">
                {p.serviceIds.map((sid) => services.find((s) => s.id === sid)?.name).filter(Boolean).join(' + ')}
              </p>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <span className="font-mono tabular-nums font-semibold">{formatXof(p.priceXof)}</span>
              <button
                type="button"
                onClick={() => onEdit(p)}
                aria-label={`Modifier ${p.name}`}
                className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-sky-500 cursor-pointer"
              >
                <Pencil className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
        {packages.length === 0 && (
          <p className="py-4 text-xs text-slate-500 text-center">Aucun forfait configuré.</p>
        )}
      </div>
    </section>
  );
}
