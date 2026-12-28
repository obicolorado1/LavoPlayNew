import type { VehicleCategory } from '../../types/domain';

interface ServicePricingFieldsProps {
  vehicleCategories: VehicleCategory[];
  pricesByCat: Record<string, number>;
  basePriceXof: number;
  onPriceChange: (categoryId: string, rawValue: string) => void;
}

/** Tarifs spécifiques par catégorie de véhicule (vide = tarif de base). */
export function ServicePricingFields({
  vehicleCategories,
  pricesByCat,
  basePriceXof,
  onPriceChange,
}: ServicePricingFieldsProps) {
  return (
      <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-2">
        <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
          Tarifs spécifiques par catégorie de véhicule (FCFA)
        </p>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
          {vehicleCategories.map((vc) => (
            <label key={vc.id} className="block">
              <span className="text-[11px] text-slate-500">{vc.name}</span>
              <input
                type="number"
                min={0}
                step={500}
                value={pricesByCat[vc.id] ?? ''}
                placeholder={String(basePriceXof)}
                onChange={(e) => onPriceChange(vc.id, e.target.value)}
                className="mt-1 w-full min-h-[38px] px-2.5 rounded-lg bg-slate-50 dark:bg-[#090D14] border border-slate-200 dark:border-slate-700 text-xs font-mono tabular-nums"
              />
            </label>
          ))}
        </div>
      </div>
  );
}
