import { EQUIPMENT_CATALOG } from '../../lib/equipments';
import type { VehicleCategory } from '../../types/domain';

interface ServiceCompatibilityFieldsProps {
  vehicleCategories: VehicleCategory[];
  compatibleIds: string[];
  onToggle: (categoryId: string, checked: boolean) => void;
  requiredEquipmentIds: string[];
  onToggleEquipment: (equipmentId: string, checked: boolean) => void;
}

/**
 * Compatibilités d'une prestation (§4.4 et §19) : catégories de
 * véhicules acceptées (aucune case = toutes) et équipements de baie
 * requis (une baie doit tous les posséder pour être proposée).
 */
export function ServiceCompatibilityFields({
  vehicleCategories,
  compatibleIds,
  onToggle,
  requiredEquipmentIds,
  onToggleEquipment,
}: ServiceCompatibilityFieldsProps) {
  return (
    <>
      <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-2">
        <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
          Catégories de véhicules compatibles
        </p>
        <p className="text-[11px] text-slate-500">
          Aucune case cochée = prestation compatible avec toutes les catégories.
        </p>
        <div className="flex flex-wrap gap-2">
          {vehicleCategories.map((vc) => {
            const checked = compatibleIds.includes(vc.id);
            return (
              <label
                key={vc.id}
                className={`inline-flex items-center gap-2 px-3 min-h-[34px] rounded-lg border text-xs cursor-pointer ${
                  checked
                    ? 'border-sky-500 bg-sky-500/10 text-sky-700 dark:text-sky-300'
                    : 'border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                }`}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={(e) => onToggle(vc.id, e.target.checked)}
                  className="h-4 w-4 accent-sky-600"
                />
                <span>
                  {vc.name} ({vc.sizeClass})
                </span>
              </label>
            );
          })}
        </div>
      </div>

      <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-2">
        <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
          Équipements de baie requis
        </p>
        <p className="text-[11px] text-slate-500">
          Aucune case cochée = possible dans toutes les baies. Sinon, la baie doit posséder tous
          les équipements cochés.
        </p>
        <div className="flex flex-wrap gap-2">
          {EQUIPMENT_CATALOG.map((eq) => {
            const checked = requiredEquipmentIds.includes(eq.id);
            return (
              <label
                key={eq.id}
                className={`inline-flex items-center gap-2 px-3 min-h-[34px] rounded-lg border text-xs cursor-pointer ${
                  checked
                    ? 'border-sky-500 bg-sky-500/10 text-sky-700 dark:text-sky-300'
                    : 'border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                }`}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={(e) => onToggleEquipment(eq.id, e.target.checked)}
                  className="h-4 w-4 accent-sky-600"
                />
                <span>{eq.label}</span>
              </label>
            );
          })}
        </div>
      </div>
    </>
  );
}
