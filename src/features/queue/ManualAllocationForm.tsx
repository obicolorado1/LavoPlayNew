import { AlertTriangle, Check, CheckCircle2 } from 'lucide-react';
import { isBayCompatibleWithOrder, isWorkerAvailable } from '../../services/resourceAllocationService';
import type { Bay, Employee, VehicleCategory, WashOrder } from '../../types/domain';

interface ManualAllocationFormProps {
  order: WashOrder;
  bays: Bay[];
  employees: Employee[];
  vehicleCategories: VehicleCategory[];
  minTeamSize: number;
  manualBayId: string;
  onSelectBay: (bayId: string) => void;
  manualWorkerIds: string[];
  onToggleWorker: (workerId: string) => void;
  manualSkillsOk: boolean;
  canOverride: boolean;
  manualBlocked: boolean;
  overrideEnabled: boolean;
  onOverrideEnabledChange: (enabled: boolean) => void;
  overrideReason: string;
  onOverrideReasonChange: (reason: string) => void;
  canConfirmManual: boolean;
  submitting: boolean;
  onConfirm: () => void;
}

/** Mode manuel : choix baie/laveurs, garde-fous de compatibilité et dérogation §8.5. */
export function ManualAllocationForm({
  order,
  bays,
  employees,
  vehicleCategories,
  minTeamSize,
  manualBayId,
  onSelectBay,
  manualWorkerIds,
  onToggleWorker,
  manualSkillsOk,
  canOverride,
  manualBlocked,
  overrideEnabled,
  onOverrideEnabledChange,
  overrideReason,
  onOverrideReasonChange,
  canConfirmManual,
  submitting,
  onConfirm,
}: ManualAllocationFormProps) {
  return (
    <div className="space-y-4">
      <div>
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
          Choisir une baie compatible
        </p>
        <div className="grid sm:grid-cols-2 gap-2">
          {bays.map((b) => {
            const check = isBayCompatibleWithOrder(b, order, vehicleCategories);
            const selected = manualBayId === b.id;
            return (
              <button
                key={b.id}
                type="button"
                disabled={!check.ok && !(canOverride && b.isActive && b.status === 'AVAILABLE')}
                onClick={() => onSelectBay(b.id)}
                className={`p-3 rounded-xl border text-left transition-colors ${
                  !check.ok && !(canOverride && b.isActive && b.status === 'AVAILABLE')
                    ? 'opacity-45 cursor-not-allowed border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-[#090D14]'
                    : selected
                      ? 'border-sky-500 bg-sky-500/10 cursor-pointer'
                      : 'border-slate-200 dark:border-slate-700 hover:border-slate-400 cursor-pointer'
                }`}
              >
                <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                  {b.name}
                </p>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 truncate">
                  {check.ok ? `Libre · Max ${b.vehicleSizeLimit}` : check.reason}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
          Choisir les laveurs (min {minTeamSize})
        </p>
        <div className="space-y-2">
          {employees.map((emp) => {
            const avail = isWorkerAvailable(emp);
            const selected = manualWorkerIds.includes(emp.id);
            return (
              <button
                key={emp.id}
                type="button"
                disabled={!avail}
                onClick={() => onToggleWorker(emp.id)}
                className={`w-full p-3 rounded-xl border flex items-center justify-between gap-3 text-left transition-colors ${
                  !avail
                    ? 'opacity-45 cursor-not-allowed border-slate-200 dark:border-slate-800'
                    : selected
                      ? 'border-sky-500 bg-sky-500/10 cursor-pointer'
                      : 'border-slate-200 dark:border-slate-700 cursor-pointer'
                }`}
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-slate-900 dark:text-white">
                    {emp.firstName} {emp.lastName}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {emp.skillServiceIds.length} compétence(s) · Charge {emp.currentAssignmentCount}/{emp.maxConcurrentAssignments}
                  </p>
                </div>
                <span
                  className={`w-5 h-5 rounded-md border inline-flex items-center justify-center shrink-0 ${
                    selected
                      ? 'border-sky-500 bg-sky-500 text-white'
                      : 'border-slate-300 dark:border-slate-600'
                  }`}
                >
                  {selected && <Check className="w-3.5 h-3.5" />}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {manualBayId && manualWorkerIds.length > 0 && !manualSkillsOk && (
        <p className="text-xs text-rose-500 flex items-center gap-1.5">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>L’équipe choisie ne couvre pas toutes les compétences requises.</span>
        </p>
      )}

      {canOverride && manualBlocked && (
        <div className="p-3 rounded-xl border border-amber-500/40 bg-amber-500/10 space-y-2">
          <label className="flex items-center gap-2 text-xs font-medium text-amber-800 dark:text-amber-300 cursor-pointer">
            <input
              type="checkbox"
              checked={overrideEnabled}
              onChange={(e) => onOverrideEnabledChange(e.target.checked)}
              className="h-4 w-4 accent-amber-600"
            />
            <span>Forcer malgré les incompatibilités (dérogation responsable)</span>
          </label>
          {overrideEnabled && (
            <>
              <p className="text-[11px] text-amber-700 dark:text-amber-300/90">
                La baie, la prestation ou les compétences ne sont pas toutes compatibles.
                La dérogation et son motif seront enregistrés dans l’affectation et
                l’historique.
              </p>
              <textarea
                value={overrideReason}
                onChange={(e) => onOverrideReasonChange(e.target.value)}
                placeholder="Motif de la dérogation (8 caractères minimum)…"
                rows={2}
                className="w-full px-3 py-2 rounded-lg bg-white dark:bg-[#090D14] border border-amber-500/40 text-sm"
              />
            </>
          )}
        </div>
      )}
      {!canOverride && manualBlocked && (
        <p className="text-xs text-rose-500">
          Seul un propriétaire ou un responsable peut déroger aux incompatibilités.
        </p>
      )}

      <button
        type="button"
        disabled={!canConfirmManual || submitting}
        onClick={onConfirm}
        className="w-full min-h-[46px] rounded-xl bg-sky-600 hover:bg-sky-500 disabled:opacity-50 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
      >
        <CheckCircle2 className="w-4 h-4" />
        <span>Confirmer l’affectation manuelle</span>
      </button>
    </div>
  );
}
