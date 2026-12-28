import { ChevronDown, ChevronUp, Plus } from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useStationData } from '../../context/StationDataContext';
import { saveVehicleCategory } from '../../services/catalogRepository';
import type { VehicleSizeClass } from '../../types/domain';

/** Catégories de véhicules : ajout, réordonnancement ↑↓, activation. */
export function VehicleCategoriesSection({ onToast }: { onToast: (msg: string) => void }) {
  const { activeStationId } = useAuth();
  const { vehicleCategories } = useStationData();
  const [newVcName, setNewVcName] = useState('');
  const [newVcSize, setNewVcSize] = useState<VehicleSizeClass>('M');

  // Réorganisation (§4.2) : après déplacement, on renumérote toute la
  // liste (1..n) pour absorber d'éventuels sortOrder en double.
  const moveVehicleCategory = async (id: string, dir: -1 | 1) => {
    if (!activeStationId) return;
    const sorted = [...vehicleCategories].sort((a, b) => a.sortOrder - b.sortOrder);
    const idx = sorted.findIndex((c) => c.id === id);
    const target = idx + dir;
    if (idx < 0 || target < 0 || target >= sorted.length) return;
    const movingCat = sorted[idx];
    const targetCat = sorted[target];
    if (!movingCat || !targetCat) return;
    sorted[idx] = targetCat;
    sorted[target] = movingCat;
    for (let i = 0; i < sorted.length; i++) {
      const c = sorted[i];
      if (!c) continue;
      if (c.sortOrder !== i + 1) {
        await saveVehicleCategory(activeStationId, {
          id: c.id,
          name: c.name,
          description: c.description,
          sizeClass: c.sizeClass,
          sortOrder: i + 1,
          isActive: c.isActive,
        });
      }
    }
    onToast('Ordre des catégories mis à jour.');
  };

  return (
    <section className="p-5 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 space-y-3">
      <h3 className="font-display text-base font-semibold">Catégories de véhicules</h3>
      <div className="flex gap-2">
        <input
          type="text"
          value={newVcName}
          onChange={(e) => setNewVcName(e.target.value)}
          placeholder="Ex : Coupé, Utilitaire"
          className="flex-1 min-h-[40px] px-3 rounded-xl bg-slate-50 dark:bg-[#090D14] border border-slate-200 dark:border-slate-700 text-sm"
        />
        <select
          value={newVcSize}
          onChange={(e) => setNewVcSize(e.target.value as VehicleSizeClass)}
          className="w-20 min-h-[40px] px-2 rounded-xl bg-slate-50 dark:bg-[#090D14] border border-slate-200 dark:border-slate-700 text-sm"
        >
          {(['XS', 'S', 'M', 'L', 'XL'] as VehicleSizeClass[]).map((sz) => (
            <option key={sz} value={sz}>{sz}</option>
          ))}
        </select>
        <button
          type="button"
          onClick={async () => {
            if (!activeStationId || !newVcName.trim()) return;
            await saveVehicleCategory(activeStationId, {
              name: newVcName,
              sizeClass: newVcSize,
              sortOrder: vehicleCategories.length + 1,
              isActive: true,
            });
            setNewVcName('');
            onToast('Catégorie ajoutée.');
          }}
          className="min-h-[40px] px-3 rounded-xl bg-sky-600 text-white cursor-pointer"
          aria-label="Ajouter catégorie véhicule"
        >
          <Plus className="w-4 h-4" />
        </button>
      </div>
      <div className="divide-y divide-slate-200/80 dark:divide-slate-800/80 text-sm">
        {vehicleCategories.map((c, idx) => (
          <div key={c.id} className="py-2 flex items-center justify-between gap-2">
            <span className={c.isActive ? '' : 'line-through opacity-50'}>
              {c.name} · <span className="text-xs text-slate-500 font-mono">{c.sizeClass}</span>
            </span>
            <span className="flex items-center gap-2 shrink-0">
              <span className="flex flex-col">
                <button
                  type="button"
                  disabled={idx === 0}
                  onClick={() => void moveVehicleCategory(c.id, -1)}
                  aria-label={`Monter ${c.name}`}
                  className="h-6 w-7 inline-flex items-center justify-center text-slate-500 hover:text-sky-500 cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
                >
                  <ChevronUp className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  disabled={idx === vehicleCategories.length - 1}
                  onClick={() => void moveVehicleCategory(c.id, 1)}
                  aria-label={`Descendre ${c.name}`}
                  className="h-6 w-7 inline-flex items-center justify-center text-slate-500 hover:text-sky-500 cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
                >
                  <ChevronDown className="w-4 h-4" />
                </button>
              </span>
              <button
                type="button"
                onClick={async () => {
                  if (!activeStationId) return;
                  await saveVehicleCategory(activeStationId, {
                    id: c.id,
                    name: c.name,
                    description: c.description,
                    sizeClass: c.sizeClass,
                    sortOrder: c.sortOrder,
                    isActive: !c.isActive,
                  });
                }}
                className="text-xs text-sky-600 dark:text-sky-400 cursor-pointer"
              >
                {c.isActive ? 'Désactiver' : 'Activer'}
              </button>
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}
