import { Pencil, Plus } from 'lucide-react';
import { useStationData } from '../../context/StationDataContext';
import { formatXof } from '../../lib/format';
import type { ServiceItem } from '../../types/domain';

interface ServicesListSectionProps {
  onCreate: () => void;
  onEdit: (service: ServiceItem) => void;
}

/** Prestations & grilles tarifaires FCFA par catégorie de véhicule. */
export function ServicesListSection({ onCreate, onEdit }: ServicesListSectionProps) {
  const { services, serviceCategories } = useStationData();

  return (
    <section className="p-5 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 space-y-3">
      <div className="flex items-center justify-between gap-3">
        <h3 className="font-display text-base font-semibold">
          Prestations &amp; grilles tarifaires FCFA
        </h3>
        <button
          type="button"
          onClick={onCreate}
          className="min-h-[38px] px-3.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          <span>Prestation</span>
        </button>
      </div>
      <div className="divide-y divide-slate-200/80 dark:divide-slate-800/80 text-sm">
        {services.map((s) => (
          <div key={s.id} className="py-3 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className={`font-medium truncate ${s.isActive ? '' : 'line-through opacity-50'}`}>
                {s.name}
              </p>
              <p className="text-xs text-slate-500">
                {serviceCategories.find((c) => c.id === s.categoryId)?.name} · {s.estimatedDurationMinutes} min ·{' '}
                {Object.keys(s.pricesByCategory ?? {}).length} tarif(s) catégorie ·{' '}
                {(s.options ?? []).length} option(s)
              </p>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <span className="font-mono tabular-nums font-semibold">
                {formatXof(s.basePriceXof)}
              </span>
              <button
                type="button"
                onClick={() => onEdit(s)}
                aria-label={`Modifier ${s.name}`}
                className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-sky-500 cursor-pointer"
              >
                <Pencil className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
