import { Check } from 'lucide-react';
import { formatDuration, formatXof } from '../../lib/format';
import {
  isServiceCompatibleWithVehicleCategory,
  resolveServicePrice,
} from '../../services/pricingService';
import type { ServiceCategory, ServiceItem, ServicePackage } from '../../types/domain';

interface WizardStep2Props {
  activePackages: ServicePackage[];
  selectedPackageId: string;
  onApplyPackage: (pkg: ServicePackage) => void;
  activeSrvCats: ServiceCategory[];
  activeCatFilter: string;
  onCatFilterChange: (filter: string) => void;
  filteredServices: ServiceItem[];
  selectedServiceIds: string[];
  effVehCatId: string;
  effVehCatName: string | undefined;
  onToggleService: (id: string) => void;
  selectedOptionKeys: string[];
  onToggleOption: (srvId: string, optId: string) => void;
}

/** Étape 2 : forfaits, filtre par catégorie, prestations et options. */
export function WizardStep2({
  activePackages,
  selectedPackageId,
  onApplyPackage,
  activeSrvCats,
  activeCatFilter,
  onCatFilterChange,
  filteredServices,
  selectedServiceIds,
  effVehCatId,
  effVehCatName,
  onToggleService,
  selectedOptionKeys,
  onToggleOption,
}: WizardStep2Props) {
  return (
    <div className="space-y-4">
      {activePackages.length > 0 && (
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
            Forfaits recommandés
          </p>
          <div className="grid sm:grid-cols-2 gap-2.5">
            {activePackages.map((pkg) => {
              const active = selectedPackageId === pkg.id;
              return (
                <button
                  key={pkg.id}
                  type="button"
                  onClick={() => onApplyPackage(pkg)}
                  className={`p-3.5 rounded-xl border text-left transition-colors cursor-pointer ${
                    active
                      ? 'border-sky-500 bg-sky-500/10'
                      : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#090D14]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                      {pkg.name}
                    </span>
                    <span className="text-xs font-mono tabular-nums font-semibold text-sky-600 dark:text-sky-400 shrink-0">
                      {formatXof(pkg.priceXof)}
                    </span>
                  </div>
                  {pkg.description && (
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      {pkg.description}
                    </p>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
        <button
          type="button"
          onClick={() => onCatFilterChange('all')}
          className={`min-h-[34px] px-3 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
            activeCatFilter === 'all'
              ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900'
              : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
          }`}
        >
          Toutes
        </button>
        {activeSrvCats.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => onCatFilterChange(cat.id)}
            className={`min-h-[34px] px-3 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
              activeCatFilter === cat.id
                ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
            }`}
          >
            {cat.name}
          </button>
        ))}
      </div>

      <div className="space-y-2">
        {filteredServices.map((srv) => {
          const selected = selectedServiceIds.includes(srv.id);
          const incompatible = !isServiceCompatibleWithVehicleCategory(
            srv.compatibleVehicleCategoryIds,
            effVehCatId,
          );
          const price = resolveServicePrice(srv, effVehCatId);
          return (
            <div
              key={srv.id}
              className={`rounded-xl border transition-colors ${
                selected
                  ? 'border-sky-500 bg-sky-500/8'
                  : 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#090D14]'
              }`}
            >
              <button
                type="button"
                onClick={() => onToggleService(srv.id)}
                className="w-full p-3.5 flex items-center justify-between gap-3 text-left cursor-pointer"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <span
                    className={`mt-0.5 w-5 h-5 rounded-md border inline-flex items-center justify-center shrink-0 ${
                      selected
                        ? 'border-sky-500 bg-sky-500 text-white'
                        : 'border-slate-300 dark:border-slate-600'
                    }`}
                  >
                    {selected && <Check className="w-3.5 h-3.5" />}
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                      {srv.name}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                      {formatDuration(srv.estimatedDurationMinutes)} · {srv.requiredTeamSizeMin}
                      {srv.requiredTeamSizeMax > srv.requiredTeamSizeMin
                        ? `–${srv.requiredTeamSizeMax}`
                        : ''}{' '}
                      laveur(s)
                      {incompatible && (
                        <span className="text-rose-500 font-medium">
                          {' '}
                          · Non compatible {effVehCatName || 'ce véhicule'}
                        </span>
                      )}
                    </p>
                  </div>
                </div>
                <span className="text-sm font-mono tabular-nums font-semibold text-slate-900 dark:text-white shrink-0">
                  {formatXof(price)}
                </span>
              </button>

              {selected && srv.options && srv.options.length > 0 && (
                <div className="px-4 pb-3 pt-1 flex flex-wrap gap-2 border-t border-sky-500/20">
                  {srv.options.map((opt) => {
                    const optSelected = selectedOptionKeys.includes(`${srv.id}:${opt.id}`);
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onToggleOption(srv.id, opt.id)}
                        className={`min-h-[34px] px-3 rounded-lg text-xs font-medium border cursor-pointer transition-colors ${
                          optSelected
                            ? 'border-sky-500 bg-sky-600 text-white'
                            : 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        + {opt.name} ({formatXof(opt.additionalPriceXof)})
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
