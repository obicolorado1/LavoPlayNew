import { Check } from 'lucide-react';
import { MANAGER_PERMISSION_LIST, MANAGER_PRESETS } from '../../lib/managerPermissions';
import type { ManagerPermissionKey, ManagerPermissions } from '../../types/domain';

interface ManagerPermissionsPickerProps {
  permissions: ManagerPermissions;
  onTogglePerm: (key: ManagerPermissionKey) => void;
  onApplyPreset: (preset: 'FULL' | 'SHIFT_LEAD' | 'CASHIER') => void;
}

/** Modèles rapides de rôle + grille des permissions du gérant. */
export function ManagerPermissionsPicker({
  permissions,
  onTogglePerm,
  onApplyPreset,
}: ManagerPermissionsPickerProps) {
  return (
    <div className="space-y-2">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <span className="text-xs font-medium text-slate-500">Modèles rapides de rôle</span>
      <div className="flex flex-wrap gap-1.5">
        {(['FULL', 'SHIFT_LEAD', 'CASHIER'] as const).map((key) => (
          <button
            key={key}
            type="button"
            onClick={() => onApplyPreset(key)}
            className="min-h-[30px] px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-[11px] font-medium text-slate-600 dark:text-slate-300 hover:border-sky-500 hover:text-sky-500 cursor-pointer"
          >
            {MANAGER_PRESETS[key].label}
          </button>
        ))}
      </div>
    </div>

    <div className="grid sm:grid-cols-2 gap-1.5">
      {MANAGER_PERMISSION_LIST.map((perm) => {
        const checked = Boolean(permissions[perm.key]);
        return (
          <button
            key={perm.key}
            type="button"
            onClick={() => onTogglePerm(perm.key)}
            className={`p-2.5 rounded-xl border text-left flex items-start justify-between gap-2 cursor-pointer transition-colors ${
              checked
                ? 'border-sky-500 bg-sky-500/10'
                : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/60'
            }`}
          >
            <div className="min-w-0">
              <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                {perm.label}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                {perm.description}
              </p>
            </div>
            <span
              className={`mt-0.5 w-4 h-4 rounded flex items-center justify-center shrink-0 border ${
                checked
                  ? 'bg-sky-600 border-sky-600 text-white'
                  : 'border-slate-300 dark:border-slate-600'
              }`}
            >
              {checked && <Check className="w-3 h-3" />}
            </span>
          </button>
        );
      })}
    </div>
    </div>
  );
}
