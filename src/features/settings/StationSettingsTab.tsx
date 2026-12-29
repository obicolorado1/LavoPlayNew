import { useState, type FormEvent } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useStationData } from '../../context/StationDataContext';
import { seedStationPreset, updateStationSettings } from '../../services/stationRepository';

export function StationSettingsTab({ onToast }: { onToast: (msg: string) => void }) {
  const { activeStationId } = useAuth();
  const { station } = useStationData();

  const [name, setName] = useState(station?.name || '');
  const [city, setCity] = useState(station?.city || 'Abidjan');
  const [commune, setCommune] = useState(station?.commune || '');
  const [address, setAddress] = useState(station?.address || '');
  const [phone, setPhone] = useState(station?.phone || '');
  const [openingHours, setOpeningHours] = useState(station?.openingHours || '07h30 - 20h00');
  const [receiptFooter, setReceiptFooter] = useState(
    station?.receiptFooter || 'Merci pour votre confiance — À bientôt !',
  );
  const [logoUrl, setLogoUrl] = useState(station?.logoUrl || '');
  const [queueAlertMinutes, setQueueAlertMinutes] = useState(station?.queueAlertMinutes ?? 20);
  const [allocationMode, setAllocationMode] = useState<'ASSISTED' | 'AUTO'>(
    station?.allocationMode || 'ASSISTED',
  );
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!activeStationId) return;
    setSaving(true);
    const resolvedName = name || station?.name;
    try {
      await updateStationSettings(activeStationId, {
        ...(resolvedName ? { name: resolvedName } : {}),
        city,
        commune,
        address,
        phone,
        openingHours,
        receiptFooter,
        logoUrl: logoUrl.trim(),
        queueAlertMinutes,
        allocationMode,
      });
      onToast('Paramètres de la station enregistrés.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={(e) => void handleSubmit(e)}
      className="p-5 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 space-y-4 max-w-2xl"
    >
      <div className="grid sm:grid-cols-2 gap-3.5">
        <label className="block sm:col-span-2">
          <span className="text-xs font-medium text-slate-500">Nom commercial</span>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="mt-1 w-full min-h-[42px] px-3.5 rounded-xl bg-slate-50 dark:bg-[#090D14] border border-slate-200 dark:border-slate-700 text-sm"
          />
        </label>
        <label className="block sm:col-span-2">
          <span className="text-xs font-medium text-slate-500">Logo de la station (URL)</span>
          <input
            type="url"
            value={logoUrl}
            onChange={(e) => setLogoUrl(e.target.value)}
            placeholder="https://… (vide = aucun logo)"
            className="mt-1 w-full min-h-[42px] px-3.5 rounded-xl bg-slate-50 dark:bg-[#090D14] border border-slate-200 dark:border-slate-700 text-sm"
          />
          {logoUrl.trim() && (
            <img
              src={logoUrl.trim()}
              alt="Aperçu du logo de la station"
              className="mt-2 h-12 w-auto max-w-[180px] object-contain rounded-lg bg-white p-1"
            />
          )}
        </label>
        <label className="block">
          <span className="text-xs font-medium text-slate-500">Ville</span>
          <input
            type="text"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            className="mt-1 w-full min-h-[42px] px-3.5 rounded-xl bg-slate-50 dark:bg-[#090D14] border border-slate-200 dark:border-slate-700 text-sm"
          />
        </label>
        <label className="block">
          <span className="text-xs font-medium text-slate-500">Commune / Quartier</span>
          <input
            type="text"
            value={commune}
            onChange={(e) => setCommune(e.target.value)}
            className="mt-1 w-full min-h-[42px] px-3.5 rounded-xl bg-slate-50 dark:bg-[#090D14] border border-slate-200 dark:border-slate-700 text-sm"
          />
        </label>
        <label className="block sm:col-span-2">
          <span className="text-xs font-medium text-slate-500">Adresse / Repère</span>
          <input
            type="text"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            className="mt-1 w-full min-h-[42px] px-3.5 rounded-xl bg-slate-50 dark:bg-[#090D14] border border-slate-200 dark:border-slate-700 text-sm"
          />
        </label>
        <label className="block">
          <span className="text-xs font-medium text-slate-500">Téléphone</span>
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="mt-1 w-full min-h-[42px] px-3.5 rounded-xl bg-slate-50 dark:bg-[#090D14] border border-slate-200 dark:border-slate-700 text-sm"
          />
        </label>
        <label className="block">
          <span className="text-xs font-medium text-slate-500">Horaires d’activité</span>
          <input
            type="text"
            value={openingHours}
            onChange={(e) => setOpeningHours(e.target.value)}
            className="mt-1 w-full min-h-[42px] px-3.5 rounded-xl bg-slate-50 dark:bg-[#090D14] border border-slate-200 dark:border-slate-700 text-sm"
          />
        </label>
        <label className="block">
          <span className="text-xs font-medium text-slate-500">Seuil alerte attente (min)</span>
          <input
            type="number"
            min={5}
            max={120}
            value={queueAlertMinutes}
            onChange={(e) => setQueueAlertMinutes(Number(e.target.value) || 20)}
            className="mt-1 w-full min-h-[42px] px-3.5 rounded-xl bg-slate-50 dark:bg-[#090D14] border border-slate-200 dark:border-slate-700 text-sm font-mono tabular-nums"
          />
        </label>
        <label className="block">
          <span className="text-xs font-medium text-slate-500">Mode d’affectation par défaut</span>
          <select
            value={allocationMode}
            onChange={(e) => setAllocationMode(e.target.value as 'ASSISTED' | 'AUTO')}
            className="mt-1 w-full min-h-[42px] px-3.5 rounded-xl bg-slate-50 dark:bg-[#090D14] border border-slate-200 dark:border-slate-700 text-sm"
          >
            <option value="ASSISTED">Assisté (validation humaine)</option>
            <option value="AUTO">Automatique</option>
          </select>
        </label>
        <label className="block sm:col-span-2">
          <span className="text-xs font-medium text-slate-500">Pied de page des reçus</span>
          <input
            type="text"
            value={receiptFooter}
            onChange={(e) => setReceiptFooter(e.target.value)}
            className="mt-1 w-full min-h-[42px] px-3.5 rounded-xl bg-slate-50 dark:bg-[#090D14] border border-slate-200 dark:border-slate-700 text-sm"
          />
        </label>
      </div>

      <div className="flex flex-wrap items-center gap-3 pt-2">
        <button
          type="submit"
          disabled={saving}
          className="min-h-[42px] px-5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-sm font-semibold cursor-pointer disabled:opacity-60"
        >
          {saving ? 'Enregistrement…' : 'Enregistrer'}
        </button>
        {station && !station.demoSeeded && (
          <button
            type="button"
            onClick={async () => {
              await seedStationPreset(station.id, false);
              onToast('Catalogue Côte d’Ivoire chargé.');
            }}
            className="min-h-[42px] px-4 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-medium cursor-pointer"
          >
            Charger le catalogue type FCFA
          </button>
        )}
      </div>
    </form>
  );
}
