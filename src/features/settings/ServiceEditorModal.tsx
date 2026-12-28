import { Plus, Trash2 } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { ModalSheet } from '../../components/ui/ModalSheet';
import { useAuth } from '../../context/AuthContext';
import { useStationData } from '../../context/StationDataContext';
import { makeId } from '../../lib/firebase';
import { saveServiceItem } from '../../services/catalogRepository';
import type { ServiceItem, ServiceOption } from '../../types/domain';

interface ServiceEditorModalProps {
  open: boolean;
  editing: ServiceItem | null;
  onClose: () => void;
  onSaved: (msg: string) => void;
}

export function ServiceEditorModal({ open, editing, onClose, onSaved }: ServiceEditorModalProps) {
  const { activeStationId } = useAuth();
  const { serviceCategories, vehicleCategories } = useStationData();

  const [name, setName] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [description, setDescription] = useState('');
  const [basePriceXof, setBasePriceXof] = useState(3000);
  const [duration, setDuration] = useState(30);
  const [minTeam, setMinTeam] = useState(1);
  const [maxTeam, setMaxTeam] = useState(2);
  const [isActive, setIsActive] = useState(true);
  const [pricesByCat, setPricesByCat] = useState<Record<string, number>>({});
  const [compatibleIds, setCompatibleIds] = useState<string[]>([]);
  const [options, setOptions] = useState<ServiceOption[]>([]);
  const [optName, setOptName] = useState('');
  const [optPrice, setOptPrice] = useState(1000);
  const [optDur, setOptDur] = useState(10);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (editing) {
      setName(editing.name);
      setCategoryId(editing.categoryId);
      setDescription(editing.description || '');
      setBasePriceXof(editing.basePriceXof);
      setDuration(editing.estimatedDurationMinutes);
      setMinTeam(editing.requiredTeamSizeMin);
      setMaxTeam(editing.requiredTeamSizeMax);
      setIsActive(editing.isActive);
      setPricesByCat({ ...(editing.pricesByCategory ?? {}) });
      setCompatibleIds([...(editing.compatibleVehicleCategoryIds ?? [])]);
      setOptions([...(editing.options ?? [])]);
    } else {
      setName('');
      setCategoryId(serviceCategories[0]?.id || '');
      setDescription('');
      setBasePriceXof(3000);
      setDuration(30);
      setMinTeam(1);
      setMaxTeam(2);
      setIsActive(true);
      setPricesByCat({});
      setCompatibleIds([]);
      setOptions([]);
    }
    setOptName('');
  }, [open, editing, serviceCategories]);

  const addOption = () => {
    if (!optName.trim()) return;
    setOptions((prev) => [
      ...prev.slice(0, 9),
      {
        id: makeId('opt'),
        name: optName.trim(),
        additionalPriceXof: Math.max(0, Math.round(optPrice)),
        additionalDurationMinutes: Math.max(0, Math.round(optDur)),
      },
    ]);
    setOptName('');
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!activeStationId || !name.trim() || !categoryId) return;
    setSaving(true);
    try {
      await saveServiceItem(activeStationId, {
        id: editing?.id,
        categoryId,
        name,
        description,
        estimatedDurationMinutes: duration,
        requiredTeamSizeMin: minTeam,
        requiredTeamSizeMax: Math.max(minTeam, maxTeam),
        basePriceXof,
        pricesByCategory: pricesByCat,
        compatibleVehicleCategoryIds: compatibleIds,
        options,
        isActive,
      });
      onSaved(editing ? 'Prestation mise à jour.' : 'Prestation créée.');
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <ModalSheet
      open={open}
      onClose={onClose}
      title={editing ? `Modifier « ${editing.name} »` : 'Nouvelle prestation'}
      subtitle="Les tarifs déjà enregistrés dans les commandes passées restent figés."
      maxWidthClass="max-w-2xl"
    >
      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
        <div className="grid sm:grid-cols-2 gap-3">
          <label className="block sm:col-span-2">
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
            <span className="text-xs font-medium text-slate-500">Catégorie</span>
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="mt-1 w-full min-h-[42px] px-3 rounded-xl bg-slate-50 dark:bg-[#090D14] border border-slate-200 dark:border-slate-700 text-sm"
            >
              {serviceCategories.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="text-xs font-medium text-slate-500">Tarif de base (FCFA)</span>
            <input
              type="number"
              min={0}
              step={500}
              value={basePriceXof}
              onChange={(e) => setBasePriceXof(Number(e.target.value) || 0)}
              className="mt-1 w-full min-h-[42px] px-3 rounded-xl bg-slate-50 dark:bg-[#090D14] border border-slate-200 dark:border-slate-700 text-sm font-mono tabular-nums"
            />
          </label>
          <label className="block">
            <span className="text-xs font-medium text-slate-500">Durée estimée (min)</span>
            <input
              type="number"
              min={5}
              max={480}
              value={duration}
              onChange={(e) => setDuration(Number(e.target.value) || 20)}
              className="mt-1 w-full min-h-[42px] px-3 rounded-xl bg-slate-50 dark:bg-[#090D14] border border-slate-200 dark:border-slate-700 text-sm font-mono tabular-nums"
            />
          </label>
          <div className="grid grid-cols-2 gap-2">
            <label className="block">
              <span className="text-xs font-medium text-slate-500">Laveurs min</span>
              <input
                type="number"
                min={1}
                max={5}
                value={minTeam}
                onChange={(e) => setMinTeam(Number(e.target.value) || 1)}
                className="mt-1 w-full min-h-[42px] px-3 rounded-xl bg-slate-50 dark:bg-[#090D14] border border-slate-200 dark:border-slate-700 text-sm font-mono tabular-nums"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-500">Laveurs max</span>
              <input
                type="number"
                min={minTeam}
                max={5}
                value={maxTeam}
                onChange={(e) => setMaxTeam(Number(e.target.value) || minTeam)}
                className="mt-1 w-full min-h-[42px] px-3 rounded-xl bg-slate-50 dark:bg-[#090D14] border border-slate-200 dark:border-slate-700 text-sm font-mono tabular-nums"
              />
            </label>
          </div>
          <label className="block sm:col-span-2">
            <span className="text-xs font-medium text-slate-500">Description</span>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="mt-1 w-full min-h-[42px] px-3 rounded-xl bg-slate-50 dark:bg-[#090D14] border border-slate-200 dark:border-slate-700 text-sm"
            />
          </label>
        </div>

        {/* Per-category pricing */}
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
                  onChange={(e) => {
                    const val = e.target.value;
                    setPricesByCat((prev) => {
                      const next = { ...prev };
                      if (val === '') delete next[vc.id];
                      else next[vc.id] = Math.max(0, Number(val) || 0);
                      return next;
                    });
                  }}
                  className="mt-1 w-full min-h-[38px] px-2.5 rounded-lg bg-slate-50 dark:bg-[#090D14] border border-slate-200 dark:border-slate-700 text-xs font-mono tabular-nums"
                />
              </label>
            ))}
          </div>
        </div>

        {/* Compatible vehicle categories (§4.4 : vide = toutes) */}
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
                    onChange={(e) =>
                      setCompatibleIds((prev) =>
                        e.target.checked
                          ? [...prev, vc.id]
                          : prev.filter((x) => x !== vc.id),
                      )
                    }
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

        {/* Options */}
        <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-2">
          <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
            Options / suppléments
          </p>
          <div className="grid sm:grid-cols-4 gap-2">
            <input
              type="text"
              value={optName}
              onChange={(e) => setOptName(e.target.value)}
              placeholder="Nom (ex: Cire brillante)"
              className="sm:col-span-2 min-h-[38px] px-3 rounded-lg bg-slate-50 dark:bg-[#090D14] border border-slate-200 dark:border-slate-700 text-xs"
            />
            <input
              type="number"
              min={0}
              step={500}
              value={optPrice}
              onChange={(e) => setOptPrice(Number(e.target.value) || 0)}
              placeholder="+ FCFA"
              className="min-h-[38px] px-2.5 rounded-lg bg-slate-50 dark:bg-[#090D14] border border-slate-200 dark:border-slate-700 text-xs font-mono tabular-nums"
            />
            <div className="flex gap-1.5">
              <input
                type="number"
                min={0}
                value={optDur}
                onChange={(e) => setOptDur(Number(e.target.value) || 0)}
                placeholder="min"
                className="w-full min-h-[38px] px-2 rounded-lg bg-slate-50 dark:bg-[#090D14] border border-slate-200 dark:border-slate-700 text-xs font-mono tabular-nums"
              />
              <button
                type="button"
                onClick={addOption}
                className="min-h-[38px] px-3 rounded-lg bg-slate-900 dark:bg-sky-600 text-white cursor-pointer shrink-0"
                aria-label="Ajouter option"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </div>
          {options.map((opt) => (
            <div
              key={opt.id}
              className="flex items-center justify-between px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#090D14] text-xs"
            >
              <span>
                {opt.name} · +{opt.additionalPriceXof.toLocaleString('fr-FR')} FCFA · +{opt.additionalDurationMinutes} min
              </span>
              <button
                type="button"
                onClick={() => setOptions((prev) => prev.filter((x) => x.id !== opt.id))}
                className="text-rose-500 cursor-pointer"
                aria-label="Supprimer option"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>

        <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
          <input
            type="checkbox"
            checked={isActive}
            onChange={(e) => setIsActive(e.target.checked)}
            className="h-4 w-4 accent-sky-600"
          />
          <span>Prestation active et visible lors de la création de lavages</span>
        </label>

        <button
          type="submit"
          disabled={saving}
          className="w-full min-h-[44px] rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-sm font-semibold cursor-pointer"
        >
          {saving ? 'Enregistrement…' : 'Enregistrer la prestation'}
        </button>
      </form>
    </ModalSheet>
  );
}
