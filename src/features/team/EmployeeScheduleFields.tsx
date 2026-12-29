interface EmployeeScheduleFieldsProps {
  enabled: boolean;
  onEnabledChange: (enabled: boolean) => void;
  workDays: number[];
  onToggleWorkDay: (day: number) => void;
  startHour: number;
  onStartHourChange: (hour: number) => void;
  endHour: number;
  onEndHourChange: (hour: number) => void;
}

const WEEK_DAYS: { value: number; label: string }[] = [
  { value: 1, label: 'Lun' },
  { value: 2, label: 'Mar' },
  { value: 3, label: 'Mer' },
  { value: 4, label: 'Jeu' },
  { value: 5, label: 'Ven' },
  { value: 6, label: 'Sam' },
  { value: 0, label: 'Dim' },
];

const selectCls =
  'mt-1 w-full min-h-[40px] px-2.5 rounded-xl bg-slate-50 dark:bg-[#090D14] border border-slate-200 dark:border-slate-700 text-sm';

/**
 * Quarts de travail d'un laveur (§19) : jours travaillés et fenêtre
 * horaire (fin ≤ début = quart de nuit) ; désactivé = toujours
 * disponible. Les heures sont lues dans le fuseau de l'appareil.
 */
export function EmployeeScheduleFields({
  enabled,
  onEnabledChange,
  workDays,
  onToggleWorkDay,
  startHour,
  onStartHourChange,
  endHour,
  onEndHourChange,
}: EmployeeScheduleFieldsProps) {
  return (
    <div>
      <p className="text-xs font-medium text-slate-500 mb-2">Quarts de travail</p>
      <label className="flex items-center gap-2 text-xs cursor-pointer mb-2.5">
        <input
          type="checkbox"
          checked={enabled}
          onChange={(e) => onEnabledChange(e.target.checked)}
          className="h-4 w-4 accent-sky-600"
        />
        <span>Appliquer des horaires de quart (sinon : toujours disponible)</span>
      </label>
      {enabled && (
        <div className="space-y-2.5">
          <div className="flex flex-wrap gap-1.5">
            {WEEK_DAYS.map((d) => {
              const on = workDays.includes(d.value);
              return (
                <button
                  key={d.value}
                  type="button"
                  onClick={() => onToggleWorkDay(d.value)}
                  className={`min-h-[32px] px-2.5 rounded-lg border text-[11px] font-medium cursor-pointer ${
                    on
                      ? 'border-sky-500 bg-sky-600 text-white'
                      : 'border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {d.label}
                </button>
              );
            })}
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <label className="block">
              <span className="text-xs font-medium text-slate-500">Début</span>
              <select
                value={startHour}
                onChange={(e) => onStartHourChange(Number(e.target.value))}
                className={selectCls}
              >
                {Array.from({ length: 24 }, (_, h) => h).map((h) => (
                  <option key={h} value={h}>
                    {h}h00
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-500">Fin</span>
              <select
                value={endHour}
                onChange={(e) => onEndHourChange(Number(e.target.value))}
                className={selectCls}
              >
                {Array.from({ length: 24 }, (_, i) => i + 1).map((h) => (
                  <option key={h} value={h}>
                    {h === 24 ? 'Minuit (24h)' : `${h}h00`}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <p className="text-[11px] text-slate-500">
            Aucun jour coché = tous les jours. Fin antérieure au début = quart de nuit.
          </p>
        </div>
      )}
    </div>
  );
}
