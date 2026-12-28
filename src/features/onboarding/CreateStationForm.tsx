import type { FormEvent } from 'react';
import type { StationCreationAllowance } from '../../lib/saasPlans';

interface CreateStationFormProps {
  name: string;
  onNameChange: (value: string) => void;
  city: string;
  onCityChange: (value: string) => void;
  commune: string;
  onCommuneChange: (value: string) => void;
  phone: string;
  onPhoneChange: (value: string) => void;
  queueAlertMinutes: number;
  onQueueAlertMinutesChange: (value: number) => void;
  address: string;
  onAddressChange: (value: string) => void;
  includePreset: boolean;
  onIncludePresetChange: (value: boolean) => void;
  creationAllowance: StationCreationAllowance;
  error: string;
  submitting: boolean;
  onSubmit: (e: FormEvent) => void;
}

/** Formulaire de création d'une station (avec garde-fou de quota multi-stations). */
export function CreateStationForm({
  name,
  onNameChange,
  city,
  onCityChange,
  commune,
  onCommuneChange,
  phone,
  onPhoneChange,
  queueAlertMinutes,
  onQueueAlertMinutesChange,
  address,
  onAddressChange,
  includePreset,
  onIncludePresetChange,
  creationAllowance,
  error,
  submitting,
  onSubmit,
}: CreateStationFormProps) {
  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <label className="block">
        <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
          Nom commercial
        </span>
        <input
          type="text"
          required
          value={name}
          onChange={(e) => onNameChange(e.target.value)}
          className="mt-1.5 w-full min-h-[44px] px-3.5 rounded-xl bg-slate-50 dark:bg-[#090D14] border border-slate-200 dark:border-slate-700 text-sm"
        />
      </label>
      <div className="grid grid-cols-2 gap-3">
        <label className="block">
          <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Ville</span>
          <input
            type="text"
            value={city}
            onChange={(e) => onCityChange(e.target.value)}
            className="mt-1.5 w-full min-h-[44px] px-3.5 rounded-xl bg-slate-50 dark:bg-[#090D14] border border-slate-200 dark:border-slate-700 text-sm"
          />
        </label>
        <label className="block">
          <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Commune</span>
          <input
            type="text"
            value={commune}
            onChange={(e) => onCommuneChange(e.target.value)}
            className="mt-1.5 w-full min-h-[44px] px-3.5 rounded-xl bg-slate-50 dark:bg-[#090D14] border border-slate-200 dark:border-slate-700 text-sm"
          />
        </label>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <label className="block">
          <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Téléphone</span>
          <input
            type="tel"
            value={phone}
            onChange={(e) => onPhoneChange(e.target.value)}
            className="mt-1.5 w-full min-h-[44px] px-3.5 rounded-xl bg-slate-50 dark:bg-[#090D14] border border-slate-200 dark:border-slate-700 text-sm"
          />
        </label>
        <label className="block">
          <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
            Alerte attente (min)
          </span>
          <input
            type="number"
            min={5}
            max={120}
            value={queueAlertMinutes}
            onChange={(e) => onQueueAlertMinutesChange(Number(e.target.value) || 20)}
            className="mt-1.5 w-full min-h-[44px] px-3.5 rounded-xl bg-slate-50 dark:bg-[#090D14] border border-slate-200 dark:border-slate-700 text-sm font-mono tabular-nums"
          />
        </label>
      </div>
      <label className="block">
        <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Adresse / Repère</span>
        <input
          type="text"
          value={address}
          onChange={(e) => onAddressChange(e.target.value)}
          placeholder="Boulevard Latrille, carrefour…"
          className="mt-1.5 w-full min-h-[44px] px-3.5 rounded-xl bg-slate-50 dark:bg-[#090D14] border border-slate-200 dark:border-slate-700 text-sm"
        />
      </label>
      <label className="flex items-start gap-3 p-3.5 rounded-xl bg-slate-50 dark:bg-[#090D14] border border-slate-200 dark:border-slate-800 cursor-pointer">
        <input
          type="checkbox"
          checked={includePreset}
          onChange={(e) => onIncludePresetChange(e.target.checked)}
          className="mt-0.5 h-4 w-4 rounded accent-sky-600"
        />
        <span className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
          <strong className="font-semibold text-slate-900 dark:text-slate-100">
            Préconfigurer un catalogue Côte d’Ivoire
          </strong>{' '}
          — 5 catégories véhicules, 5 prestations FCFA, 1 forfait, 4 baies et 5 laveurs.
        </span>
      </label>

      {!creationAllowance.allowed && (
        <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-800 dark:text-amber-200 leading-relaxed">
          {creationAllowance.reason}
        </div>
      )}

      {error && (
        <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-500">
          {error}
        </div>
      )}

      <button
        type="submit"
        disabled={submitting || !creationAllowance.allowed}
        className="w-full min-h-[48px] rounded-xl bg-sky-600 hover:bg-sky-500 disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm font-semibold cursor-pointer"
      >
        {submitting
          ? 'Création en cours…'
          : creationAllowance.allowed
            ? 'Lancer ma station (Essai 14j)'
            : `Quota multi-stations atteint (${creationAllowance.ownedCount}/${creationAllowance.maxAllowed})`}
      </button>
    </form>
  );
}
