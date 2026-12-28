import { Check, Pencil, Plus } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { ModalSheet } from '../../components/ui/ModalSheet';
import { useAuth } from '../../context/AuthContext';
import { useStationData } from '../../context/StationDataContext';
import { saveBay } from '../../services/catalogRepository';
import { getEffectiveLimits } from '../../lib/saasPlans';
import type { Bay, VehicleSizeClass } from '../../types/domain';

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
              onClick={() => openModal(b)}
              aria-label={`Modifier ${b.name}`}
              className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-sky-500 cursor-pointer shrink-0"
            >
              <Pencil className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>

      <ModalSheet
        open={open}
        onClose={() => setOpen(false)}
        title={editing ? `Modifier ${editing.name}` : 'Nouvelle baie'}
      >
        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          <div className="grid grid-cols-3 gap-2.5">
            <label className="block col-span-2">
              <span className="text-xs font-medium text-slate-500">Nom</span>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1 w-full min-h-[42px] px-3 rounded-xl bg-slate-50 dark:bg-[#090D14] border border-slate-200 dark:border-slate-700 text-sm"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-500">Code</span>
              <input
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                className="mt-1 w-full min-h-[42px] px-3 rounded-xl bg-slate-50 dark:bg-[#090D14] border border-slate-200 dark:border-slate-700 text-sm font-mono uppercase"
              />
            </label>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <label className="block">
              <span className="text-xs font-medium text-slate-500">Gabarit maximal</span>
              <select
                value={sizeLimit}
                onChange={(e) => setSizeLimit(e.target.value as VehicleSizeClass)}
                className="mt-1 w-full min-h-[42px] px-3 rounded-xl bg-slate-50 dark:bg-[#090D14] border border-slate-200 dark:border-slate-700 text-sm"
              >
                {(['XS', 'S', 'M', 'L', 'XL'] as VehicleSizeClass[]).map((sz) => (
                  <option key={sz} value={sz}>{sz}</option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-500">Équipements</span>
              <input
                type="text"
                value={equip}
                onChange={(e) => setEquip(e.target.value)}
                placeholder="Kärcher, aspirateur…"
                className="mt-1 w-full min-h-[42px] px-3 rounded-xl bg-slate-50 dark:bg-[#090D14] border border-slate-200 dark:border-slate-700 text-sm"
              />
            </label>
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
                    onClick={() => toggle(srvCats, sc.id, setSrvCats)}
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
                    onClick={() => toggle(vehCats, vc.id, setVehCats)}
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
              onChange={(e) => setIsActive(e.target.checked)}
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
    </div>
  );
}
