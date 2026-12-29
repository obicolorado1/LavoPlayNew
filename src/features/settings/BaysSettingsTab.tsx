import { Plus } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useStationData } from '../../context/StationDataContext';
import { saveBay } from '../../services/catalogRepository';
import { getEffectiveLimits } from '../../lib/saasPlans';
import type { Bay, VehicleSizeClass } from '../../types/domain';
import { BayEditorModal } from './BayEditorModal';
import { BaysList } from './BaysList';

/**
 * Paramètres des baies : liste et édition des gabarits/compatibilités
 * respectés par le moteur d'affectation. Présentation déléguée à
 * BaysList et BayEditorModal (Phase 8).
 */
export function BaysSettingsTab({ onToast }: { onToast: (msg: string) => void }) {
  const { activeStationId } = useAuth();
  const { station, bays, serviceCategories, vehicleCategories } = useStationData();
  const limits = getEffectiveLimits(station);

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Bay | null>(null);
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [sizeLimit, setSizeLimit] = useState<VehicleSizeClass>('L');
  const [equip, setEquip] = useState('');
  const [srvCats, setSrvCats] = useState<string[]>([]);
  const [vehCats, setVehCats] = useState<string[]>([]);
  const [equipments, setEquipments] = useState<string[]>([]);
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);

  const openModal = (bay?: Bay) => {
    if (bay) {
      setEditing(bay);
      setName(bay.name);
      setCode(bay.code);
      setSizeLimit(bay.vehicleSizeLimit);
      setEquip(bay.equipmentLabel || '');
      setSrvCats(bay.compatibleServiceCategoryIds);
      setVehCats(bay.compatibleVehicleCategoryIds);
      setEquipments(bay.equipmentIds ?? []);
      setIsActive(bay.isActive);
    } else {
      if (bays.filter((b) => b.isActive).length >= limits.maxBays) {
        onToast(`Quota atteint (${limits.maxBays} baies). Passez au forfait supérieur.`);
        return;
      }
      setEditing(null);
      setName('');
      setCode(`B0${bays.length + 1}`);
      setSizeLimit('L');
      setEquip('');
      setSrvCats([]);
      setVehCats([]);
      setEquipments([]);
      setIsActive(true);
    }
    setOpen(true);
  };

  const toggle = (list: string[], id: string, setter: (v: string[]) => void) => {
    setter(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!activeStationId || !name.trim()) return;
    setSaving(true);
    try {
      await saveBay(activeStationId, {
        id: editing?.id,
        name,
        code: code || `B0${bays.length + 1}`,
        vehicleSizeLimit: sizeLimit,
        equipmentLabel: equip,
        equipmentIds: equipments,
        compatibleServiceCategoryIds: srvCats,
        compatibleVehicleCategoryIds: vehCats,
        isActive,
      });
      onToast(editing ? 'Baie mise à jour.' : 'Baie créée.');
      setOpen(false);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Impossible d’enregistrer la baie.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="p-5 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h3 className="font-display text-base font-semibold">Baies &amp; compatibilités</h3>
          <p className="text-xs text-slate-500">
            Le moteur d’affectation respecte strictement ces gabarits et catégories compatibles.
          </p>
        </div>
        <button
          type="button"
          onClick={() => openModal()}
          className="min-h-[38px] px-3.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          <span>Nouvelle baie</span>
        </button>
      </div>

      <BaysList bays={bays} onEdit={(bay) => openModal(bay)} />

      <BayEditorModal
        open={open}
        editingBay={editing}
        name={name}
        onNameChange={setName}
        code={code}
        onCodeChange={setCode}
        sizeLimit={sizeLimit}
        onSizeLimitChange={setSizeLimit}
        equip={equip}
        onEquipChange={setEquip}
        equipments={equipments}
        onToggleEquipment={(id) => toggle(equipments, id, setEquipments)}
        serviceCategories={serviceCategories}
        srvCats={srvCats}
        onToggleSrvCat={(id) => toggle(srvCats, id, setSrvCats)}
        vehicleCategories={vehicleCategories}
        vehCats={vehCats}
        onToggleVehCat={(id) => toggle(vehCats, id, setVehCats)}
        isActive={isActive}
        onIsActiveChange={setIsActive}
        saving={saving}
        onClose={() => setOpen(false)}
        onSubmit={(e) => void handleSubmit(e)}
      />
    </div>
  );
}
