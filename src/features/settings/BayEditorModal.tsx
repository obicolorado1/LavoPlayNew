import { Check } from 'lucide-react';
import type { FormEvent } from 'react';
import { ModalSheet } from '../../components/ui/ModalSheet';
import { EQUIPMENT_CATALOG } from '../../lib/equipments';
import type { Bay, ServiceCategory, VehicleCategory, VehicleSizeClass } from '../../types/domain';

interface BayEditorModalProps {
  open: boolean;
  editingBay: Bay | null;
  name: string;
  onNameChange: (value: string) => void;
  code: string;
  onCodeChange: (value: string) => void;
  sizeLimit: VehicleSizeClass;
  onSizeLimitChange: (value: VehicleSizeClass) => void;
  equip: string;
  onEquipChange: (value: string) => void;
  equipments: string[];
  onToggleEquipment: (id: string) => void;
  serviceCategories: ServiceCategory[];
  srvCats: string[];
  onToggleSrvCat: (id: string) => void;
  vehicleCategories: VehicleCategory[];
  vehCats: string[];
  onToggleVehCat: (id: string) => void;
  isActive: boolean;
  onIsActiveChange: (value: boolean) => void;
  saving: boolean;
  onClose: () => void;
  onSubmit: (e: FormEvent) => void;
}

/** Création/édition d'une baie : gabarit, équipements et compatibilités. */
export function BayEditorModal({
  open,
  editingBay,
  name,
  onNameChange,
  code,
  onCodeChange,
  sizeLimit,
  onSizeLimitChange,
  equip,
  onEquipChange,
  equipments,
  onToggleEquipment,
  serviceCategories,
  srvCats,
  onToggleSrvCat,
  vehicleCategories,
  vehCats,
  onToggleVehCat,
  isActive,
  onIsActiveChange,
  saving,
  onClose,
  onSubmit,
}: BayEditorModalProps) {
  return (
    <ModalSheet
      open={open}
      onClose={onClose}
      title={editingBay ? `Modifier ${editingBay.name}` : 'Nouvelle baie'}
    >
      <form onSubmit={onSubmit} className="space-y-4">
        <div className="grid grid-cols-3 gap-2.5">
          <label className="block col-span-2">
            <span className="text-xs font-medium text-slate-500">Nom</span>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => onNameChange(e.target.value)}
              className="mt-1 w-full min-h-[42px] px-3 rounded-xl bg-slate-50 dark:bg-[#090D14] border border-slate-200 dark:border-slate-700 text-sm"
            />
          </label>
          <label className="block">
            <span className="text-xs font-medium text-slate-500">Code</span>
            <input
              type="text"
              value={code}
              onChange={(e) => onCodeChange(e.target.value.toUpperCase())}
              className="mt-1 w-full min-h-[42px] px-3 rounded-xl bg-slate-50 dark:bg-[#090D14] border border-slate-200 dark:border-slate-700 text-sm font-mono uppercase"
            />
          </label>
        </div>

        <div className="grid sm:grid-cols-2 gap-3">
          <label className="block">
            <span className="text-xs font-medium text-slate-500">Gabarit maximal</span>
            <select
              value={sizeLimit}
              onChange={(e) => onSizeLimitChange(e.target.value as VehicleSizeClass)}
              className="mt-1 w-full min-h-[42px] px-3 rounded-xl bg-slate-50 dark:bg-[#090D14] border border-slate-200 dark:border-slate-700 text-sm"
            >
              {(['XS', 'S', 'M', 'L', 'XL'] as VehicleSizeClass[]).map((sz) => (
                <option key={sz} value={sz}>{sz}</option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="text-xs font-medium text-slate-500">Équipements (libellé libre)</span>
            <input
              type="text"
              value={equip}
              onChange={(e) => onEquipChange(e.target.value)}
              placeholder="Kärcher, aspirateur…"
              className="mt-1 w-full min-h-[42px] px-3 rounded-xl bg-slate-50 dark:bg-[#090D14] border border-slate-200 dark:border-slate-700 text-sm"
            />
          </label>
        </div>

        <div className="space-y-1.5">
          <p className="text-xs font-medium text-slate-500">
            Équipements installés (contrôle d'allocation)
          </p>
          <div className="grid grid-cols-2 gap-1.5">
            {EQUIPMENT_CATALOG.map((eq) => {
              const checked = equipments.includes(eq.id);
              return (
                <button
                  key={eq.id}
                  type="button"
                  onClick={() => onToggleEquipment(eq.id)}
                  className={`p-2 rounded-lg border flex items-center justify-between text-xs cursor-pointer ${
                    checked ? 'border-sky-500 bg-sky-500/10' : 'border-slate-200 dark:border-slate-800'
                  }`}
                >
                  <span className="truncate">{eq.label}</span>
                  {checked && <Check className="w-3.5 h-3.5 text-sky-500 shrink-0" />}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-1.5">
          <p className="text-xs font-medium text-slate-500">
            Catégories de prestations compatibles (vide = toutes)
          </p>
          <div className="grid grid-cols-2 gap-1.5">
            {serviceCategories.map((sc) => {
              const checked = srvCats.includes(sc.id);
              return (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => onToggleSrvCat(sc.id)}
                  className={`p-2 rounded-lg border flex items-center justify-between text-xs cursor-pointer ${
                    checked ? 'border-sky-500 bg-sky-500/10' : 'border-slate-200 dark:border-slate-800'
                  }`}
                >
                  <span className="truncate">{sc.name}</span>
                  {checked && <Check className="w-3.5 h-3.5 text-sky-500 shrink-0" />}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-1.5">
          <p className="text-xs font-medium text-slate-500">
            Catégories de véhicules autorisées (vide = toutes selon gabarit)
          </p>
          <div className="grid grid-cols-2 gap-1.5">
            {vehicleCategories.map((vc) => {
              const checked = vehCats.includes(vc.id);
              return (
                <button
                  key={vc.id}
                  type="button"
                  onClick={() => onToggleVehCat(vc.id)}
                  className={`p-2 rounded-lg border flex items-center justify-between text-xs cursor-pointer ${
                    checked ? 'border-sky-500 bg-sky-500/10' : 'border-slate-200 dark:border-slate-800'
                  }`}
                >
                  <span className="truncate">{vc.name}</span>
                  {checked && <Check className="w-3.5 h-3.5 text-sky-500 shrink-0" />}
                </button>
              );
            })}
          </div>
        </div>

        <label className="flex items-center gap-2 text-xs cursor-pointer">
          <input
            type="checkbox"
            checked={isActive}
            onChange={(e) => onIsActiveChange(e.target.checked)}
            className="h-4 w-4 accent-sky-600"
          />
          <span>Baie active</span>
        </label>

        <button
          type="submit"
          disabled={saving}
          className="w-full min-h-[44px] rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-sm font-semibold cursor-pointer"
        >
          {saving ? 'Enregistrement…' : 'Enregistrer la baie'}
        </button>
      </form>
    </ModalSheet>
  );
}
