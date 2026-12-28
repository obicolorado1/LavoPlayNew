import { KeyRound, PauseCircle, PlayCircle, Plus, Shield } from 'lucide-react';
import { useStationData } from '../../context/StationDataContext';
import { formatDateTime } from '../../lib/format';
import { MANAGER_PERMISSION_LIST } from '../../lib/managerPermissions';
import type { StationManager } from '../../types/domain';

interface ManagersListSectionProps {
  onCreate: () => void;
  onEdit: (manager: StationManager) => void;
  onToggleActive: (manager: StationManager) => void;
}

/** En-tête + grille des gérants PIN (état vide compris). */
export function ManagersListSection({ onCreate, onEdit, onToggleActive }: ManagersListSectionProps) {
  const { managers } = useStationData();

  return (
    <>
    <div className="p-4 lg:p-5 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div className="space-y-1">
        <div className="flex items-center gap-2">
          <KeyRound className="w-4 h-4 text-sky-500" />
          <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Gérants par code PIN (5 chiffres)
          </h3>
        </div>
        <p className="text-xs text-slate-500 dark:text-slate-400 max-w-2xl">
          En tant que propriétaire, vous gardez l’administration totale. Vos gérants ouvrent leur
          quart sur l’appareil de la station avec un PIN à 5 chiffres et n’accèdent qu’aux modules
          que vous autorisez. Le retour en mode Propriétaire demande votre confirmation Google.
        </p>
      </div>
      <button
        type="button"
        onClick={onCreate}
        className="min-h-[42px] px-4 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-sm font-medium inline-flex items-center gap-2 self-start sm:self-auto whitespace-nowrap shrink-0 cursor-pointer"
      >
        <Plus className="w-4 h-4" />
        <span>Nouveau gérant</span>
      </button>
    </div>

    {managers.length === 0 ? (
      <div className="p-10 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 text-center space-y-2">
        <Shield className="w-9 h-9 mx-auto text-slate-400" />
        <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
          Aucun gérant configuré
        </p>
        <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
          Ajoutez un gérant complet, un chef de piste ou un responsable caisse avec un code PIN
          à 5 chiffres.
        </p>
      </div>
    ) : (
      <div className="grid md:grid-cols-2 gap-4">
        {managers.map((mgr) => {
          const grantedCount = MANAGER_PERMISSION_LIST.filter(
            (p) => mgr.permissions?.[p.key],
          ).length;
          return (
            <div
              key={mgr.id}
              className="p-4 lg:p-5 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 space-y-3"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h4 className="font-display text-base font-semibold text-slate-900 dark:text-white truncate">
                    {mgr.displayName}
                  </h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                    {mgr.jobTitle} · {mgr.phone || 'Sans téléphone'}
                  </p>
                </div>
                <span
                  className={`text-xs font-semibold shrink-0 ${
                    mgr.isActive ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-500'
                  }`}
                >
                  {mgr.isActive ? 'Actif' : 'Suspendu'}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 py-2.5 border-y border-slate-100 dark:border-slate-800/80 text-xs">
                <div>
                  <span className="text-slate-500 dark:text-slate-400 block">Droits accordés</span>
                  <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                    {grantedCount} / {MANAGER_PERMISSION_LIST.length}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 dark:text-slate-400 block">Dernier accès PIN</span>
                  <span className="font-mono tabular-nums text-slate-700 dark:text-slate-300">
                    {mgr.lastLoginAtMs ? formatDateTime(mgr.lastLoginAtMs) : 'Jamais'}
                  </span>
                </div>
              </div>

              <div className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                {MANAGER_PERMISSION_LIST.filter((p) => mgr.permissions?.[p.key])
                  .map((p) => p.label)
                  .join(' · ') || 'Aucune permission'}
              </div>

              <div className="flex items-center justify-between gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => void onToggleActive(mgr)}
                  className={`min-h-[36px] px-3 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 border cursor-pointer ${
                    mgr.isActive
                      ? 'border-amber-500/30 text-amber-600 dark:text-amber-400 hover:bg-amber-500/10'
                      : 'border-emerald-500/30 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/10'
                  }`}
                >
                  {mgr.isActive ? (
                    <>
                      <PauseCircle className="w-3.5 h-3.5" />
                      <span>Suspendre</span>
                    </>
                  ) : (
                    <>
                      <PlayCircle className="w-3.5 h-3.5" />
                      <span>Réactiver</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => onEdit(mgr)}
                  className="text-xs font-semibold text-sky-600 dark:text-sky-400 hover:underline cursor-pointer"
                >
                  Modifier / PIN
                </button>
              </div>
            </div>
          );
        })}
      </div>
    )}
    </>
  );
}
