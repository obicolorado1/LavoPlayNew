import { useEffect, useState, type FormEvent } from 'react';
import { ModalSheet } from '../../components/ui/ModalSheet';
import { useAuth } from '../../context/AuthContext';
import { useStationData } from '../../context/StationDataContext';
import { makeId } from '../../lib/firebase';
import { saveServiceItem } from '../../services/catalogRepository';
import type { ServiceItem, ServiceOption } from '../../types/domain';
import { ServiceCompatibilityFields } from './ServiceCompatibilityFields';
import { ServiceIdentityFields } from './ServiceIdentityFields';
import { ServiceOptionsFields } from './ServiceOptionsFields';
import { ServicePricingFields } from './ServicePricingFields';

interface ServiceEditorModalProps {
  open: boolean;
  editing: ServiceItem | null;
  onClose: () => void;
  onSaved: (msg: string) => void;
}

/**
 * Édition d'une prestation : amorçage du formulaire à l'ouverture, tarifs
 * par catégorie, compatibilités véhicules et options. Les sections du
 * formulaire vivent dans des composants dédiés du même dossier (Phase 8).
 */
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
  const [requiredSkillLevel, setRequiredSkillLevel] = useState(1);
  const [isActive, setIsActive] = useState(true);
  const [pricesByCat, setPricesByCat] = useState<Record<string, number>>({});
  const [compatibleIds, setCompatibleIds] = useState<string[]>([]);
  const [requiredEquipmentIds, setRequiredEquipmentIds] = useState<string[]>([]);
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
      setRequiredSkillLevel(editing.requiredSkillLevel ?? 1);
      setIsActive(editing.isActive);
      setPricesByCat({ ...(editing.pricesByCategory ?? {}) });
      setCompatibleIds([...(editing.compatibleVehicleCategoryIds ?? [])]);
      setRequiredEquipmentIds([...(editing.requiredEquipmentIds ?? [])]);
      setOptions([...(editing.options ?? [])]);
    } else {
      setName('');
      setCategoryId(serviceCategories[0]?.id || '');
      setDescription('');
      setBasePriceXof(3000);
      setDuration(30);
      setMinTeam(1);
      setMaxTeam(2);
      setRequiredSkillLevel(1);
      setIsActive(true);
      setPricesByCat({});
      setCompatibleIds([]);
      setRequiredEquipmentIds([]);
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

  const handleCategoryPrice = (vcId: string, val: string) => {
    setPricesByCat((prev) => {
      const next = { ...prev };
      if (val === '') delete next[vcId];
      else next[vcId] = Math.max(0, Number(val) || 0);
      return next;
    });
  };

  const toggleCompatible = (vcId: string, checked: boolean) => {
    setCompatibleIds((prev) => (checked ? [...prev, vcId] : prev.filter((x) => x !== vcId)));
  };

  const toggleRequiredEquipment = (equipmentId: string, checked: boolean) => {
    setRequiredEquipmentIds((prev) =>
      checked ? [...prev, equipmentId] : prev.filter((x) => x !== equipmentId),
    );
  };

  const removeOption = (id: string) => {
    setOptions((prev) => prev.filter((x) => x.id !== id));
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
        requiredSkillLevel,
        basePriceXof,
        pricesByCategory: pricesByCat,
        compatibleVehicleCategoryIds: compatibleIds,
        requiredEquipmentIds,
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
        <ServiceIdentityFields
          serviceCategories={serviceCategories}
          name={name}
          onNameChange={setName}
          categoryId={categoryId}
          onCategoryIdChange={setCategoryId}
          basePriceXof={basePriceXof}
          onBasePriceXofChange={setBasePriceXof}
          duration={duration}
          onDurationChange={setDuration}
          minTeam={minTeam}
          onMinTeamChange={setMinTeam}
          maxTeam={maxTeam}
          onMaxTeamChange={setMaxTeam}
          description={description}
          onDescriptionChange={setDescription}
        />

        <label className="block">
          <span className="text-xs font-medium text-slate-500">Niveau minimal requis des laveurs</span>
          <select value={requiredSkillLevel} onChange={(e) => setRequiredSkillLevel(Number(e.target.value))} className="mt-1 w-full min-h-[42px] px-3 rounded-xl bg-slate-50 dark:bg-[#090D14] border border-slate-200 dark:border-slate-700 text-sm">
            <option value={1}>1 — Confirmé (tout laveur formé)</option>
            <option value={2}>2 — Expérimenté</option>
            <option value={3}>3 — Expert uniquement</option>
          </select>
        </label>

        <ServicePricingFields
          vehicleCategories={vehicleCategories}
          pricesByCat={pricesByCat}
          basePriceXof={basePriceXof}
          onPriceChange={handleCategoryPrice}
        />

        <ServiceCompatibilityFields
          vehicleCategories={vehicleCategories}
          compatibleIds={compatibleIds}
          onToggle={toggleCompatible}
          requiredEquipmentIds={requiredEquipmentIds}
          onToggleEquipment={toggleRequiredEquipment}
        />

        <ServiceOptionsFields
          options={options}
          optName={optName}
          onOptNameChange={setOptName}
          optPrice={optPrice}
          onOptPriceChange={setOptPrice}
          optDur={optDur}
          onOptDurChange={setOptDur}
          onAddOption={addOption}
          onRemoveOption={removeOption}
        />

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
