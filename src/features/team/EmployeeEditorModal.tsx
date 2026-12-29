import { Check } from 'lucide-react';
import type { FormEvent } from 'react';
import { ModalSheet } from '../../components/ui/ModalSheet';
import { EmployeeScheduleFields } from './EmployeeScheduleFields';
import type { Employee, ServiceItem } from '../../types/domain';

interface EmployeeEditorModalProps {
  open: boolean;
  editing: Employee | null;
  services: ServiceItem[];
  firstName: string;
  onFirstNameChange: (value: string) => void;
  lastName: string;
  onLastNameChange: (value: string) => void;
  phone: string;
  onPhoneChange: (value: string) => void;
  photoUrl: string;
  onPhotoUrlChange: (value: string) => void;
  maxConcurrent: number;
  onMaxConcurrentChange: (value: number) => void;
  skillIds: string[];
  onToggleSkill: (serviceId: string) => void;
  skillLevels: Record<string, number>;
  onSkillLevelChange: (serviceId: string, level: number) => void;
  scheduleEnabled: boolean;
  onScheduleEnabledChange: (enabled: boolean) => void;
  workDays: number[];
  onToggleWorkDay: (day: number) => void;
  shiftStartHour: number;
  onShiftStartHourChange: (hour: number) => void;
  shiftEndHour: number;
  onShiftEndHourChange: (hour: number) => void;
  saving: boolean;
  onClose: () => void;
  onSubmit: (e: FormEvent) => void;
}

const SKILL_LEVELS: { level: number; label: string }[] = [
  { level: 1, label: 'Confirmé' },
  { level: 2, label: 'Expérimenté' },
  { level: 3, label: 'Expert' },
];

/** Création/édition d'un laveur : identité, photo, charge max et compétences. */
export function EmployeeEditorModal({
  open,
  editing,
  services,
  firstName,
  onFirstNameChange,
  lastName,
  onLastNameChange,
  phone,
  onPhoneChange,
  photoUrl,
  onPhotoUrlChange,
  maxConcurrent,
  onMaxConcurrentChange,
  skillIds,
  onToggleSkill,
  skillLevels,
  onSkillLevelChange,
  scheduleEnabled,
  onScheduleEnabledChange,
  workDays,
  onToggleWorkDay,
  shiftStartHour,
  onShiftStartHourChange,
  shiftEndHour,
  onShiftEndHourChange,
  saving,
  onClose,
  onSubmit,
}: EmployeeEditorModalProps) {
  return (
    <ModalSheet
      open={open}
      onClose={onClose}
      title={editing ? `Modifier ${editing.firstName}` : 'Nouveau laveur'}
    >
      <form onSubmit={onSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <label className="block">
            <span className="text-xs font-medium text-slate-500">Prénom</span>
            <input
              type="text"
              required
              value={firstName}
              onChange={(e) => onFirstNameChange(e.target.value)}
              className="mt-1 w-full min-h-[42px] px-3 rounded-xl bg-slate-50 dark:bg-[#090D14] border border-slate-200 dark:border-slate-700 text-sm"
            />
          </label>
          <label className="block">
            <span className="text-xs font-medium text-slate-500">Nom</span>
            <input
              type="text"
              required
              value={lastName}
              onChange={(e) => onLastNameChange(e.target.value)}
              className="mt-1 w-full min-h-[42px] px-3 rounded-xl bg-slate-50 dark:bg-[#090D14] border border-slate-200 dark:border-slate-700 text-sm"
            />
          </label>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <label className="block">
            <span className="text-xs font-medium text-slate-500">Téléphone</span>
            <input
              type="tel"
              value={phone}
              onChange={(e) => onPhoneChange(e.target.value)}
              className="mt-1 w-full min-h-[42px] px-3 rounded-xl bg-slate-50 dark:bg-[#090D14] border border-slate-200 dark:border-slate-700 text-sm"
            />
          </label>
          <label className="block">
            <span className="text-xs font-medium text-slate-500">Affectations simultanées max</span>
            <input
              type="number"
              min={1}
              max={3}
              value={maxConcurrent}
              onChange={(e) => onMaxConcurrentChange(Number(e.target.value) || 1)}
              className="mt-1 w-full min-h-[42px] px-3 rounded-xl bg-slate-50 dark:bg-[#090D14] border border-slate-200 dark:border-slate-700 text-sm font-mono tabular-nums"
            />
          </label>
        </div>

        <label className="block">
          <span className="text-xs font-medium text-slate-500">Photo du laveur (URL)</span>
          <input
            type="url"
            value={photoUrl}
            onChange={(e) => onPhotoUrlChange(e.target.value)}
            placeholder="https://… (vide = initiales)"
            className="mt-1 w-full min-h-[42px] px-3 rounded-xl bg-slate-50 dark:bg-[#090D14] border border-slate-200 dark:border-slate-700 text-sm"
          />
          {photoUrl.trim() && (
            <img
              src={photoUrl.trim()}
              alt="Aperçu de la photo du laveur"
              className="mt-2 h-14 w-14 rounded-full object-cover"
            />
          )}
        </label>

        <EmployeeScheduleFields
          enabled={scheduleEnabled}
          onEnabledChange={onScheduleEnabledChange}
          workDays={workDays}
          onToggleWorkDay={onToggleWorkDay}
          startHour={shiftStartHour}
          onStartHourChange={onShiftStartHourChange}
          endHour={shiftEndHour}
          onEndHourChange={onShiftEndHourChange}
        />

        <div>
          <p className="text-xs font-medium text-slate-500 mb-2">
            Prestations maîtrisées et niveau (utilisés par le moteur d’affectation)
          </p>
          <div className="space-y-1.5">
            {services.map((srv) => {
              const checked = skillIds.includes(srv.id);
              const level = skillLevels[srv.id] ?? 1;
              return (
                <div
                  key={srv.id}
                  className={`rounded-xl border ${
                    checked
                      ? 'border-sky-500 bg-sky-500/10 text-slate-900 dark:text-white'
                      : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onToggleSkill(srv.id)}
                    className="w-full p-2.5 flex items-center justify-between text-sm cursor-pointer"
                  >
                    <span className="truncate">{srv.name}</span>
                    {checked && <Check className="w-4 h-4 text-sky-500 shrink-0" />}
                  </button>
                  {checked && (
                    <div className="flex items-center gap-1.5 px-2.5 pb-2.5">
                      <span className="text-[11px] text-slate-500 mr-1">Niveau</span>
                      {SKILL_LEVELS.map((l) => (
                        <button
                          key={l.level}
                          type="button"
                          onClick={() => onSkillLevelChange(srv.id, l.level)}
                          className={`min-h-[28px] px-2.5 rounded-lg border text-[11px] font-medium cursor-pointer ${
                            level === l.level
                              ? 'border-sky-500 bg-sky-600 text-white'
                              : 'border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          {l.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="w-full min-h-[44px] rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-sm font-semibold cursor-pointer"
        >
          {saving ? 'Enregistrement…' : 'Enregistrer'}
        </button>
      </form>
    </ModalSheet>
  );
}
