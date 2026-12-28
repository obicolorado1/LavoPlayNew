import { Moon, RefreshCw, Sun, Trash2 } from 'lucide-react';
import { PWAInstallButton } from '../../components/ui/PWAInstallButton';
import { useStationData } from '../../context/StationDataContext';
import { useTheme } from '../../context/ThemeContext';
import { formatXof } from '../../lib/format';
import { offlineDb } from '../../lib/offlineDb';

export function AppSettingsTab({ onToast }: { onToast: (msg: string) => void }) {
  const { pendingDrafts, syncingDrafts, syncPendingDrafts, refreshPendingDrafts } = useStationData();
  const { theme, toggleTheme } = useTheme();

  return (
    <div className="space-y-5 max-w-2xl">
      <div className="grid sm:grid-cols-2 gap-4">
        <div className="p-5 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 space-y-3">
          <h3 className="font-display text-base font-semibold">Thème d’affichage</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Mode sombre par défaut ; thème clair adapté au travail extérieur en plein soleil.
          </p>
          <button
            type="button"
            onClick={toggleTheme}
            className="min-h-[42px] px-4 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold inline-flex items-center gap-2 cursor-pointer"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            <span>Passer en thème {theme === 'dark' ? 'clair' : 'sombre'}</span>
          </button>
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 space-y-3">
          <h3 className="font-display text-base font-semibold">Installation mobile (PWA)</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Installez LavoFlow sur l’écran d’accueil Android, iPhone ou ordinateur pour un accès direct.
          </p>
          <PWAInstallButton compact />
        </div>
      </div>

      <div className="p-5 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-base font-semibold">
              File de synchronisation hors ligne ({pendingDrafts.length})
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Les brouillons enregistrés sans réseau ne réservent aucune baie tant qu’ils ne sont pas confirmés par le serveur.
            </p>
          </div>
          {pendingDrafts.length > 0 && (
            <button
              type="button"
              disabled={syncingDrafts}
              onClick={async () => {
                const res = await syncPendingDrafts();
                onToast(`${res.synced} synchronisé(s), ${res.failed} échec(s).`);
              }}
              className="min-h-[38px] px-3 rounded-xl bg-amber-600 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${syncingDrafts ? 'animate-spin' : ''}`} />
              <span>Synchroniser</span>
            </button>
          )}
        </div>
        {pendingDrafts.length > 0 ? (
          <div className="divide-y divide-slate-200 dark:divide-slate-800 text-xs">
            {pendingDrafts.map((d) => (
              <div key={d.idempotencyKey} className="py-2.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-medium truncate">{d.vehicleLabel} · {formatXof(d.totalXof)}</p>
                  <p className="text-slate-500 truncate">{d.lastError || d.syncStatus}</p>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await offlineDb.pendingDrafts.delete(d.idempotencyKey);
                    await refreshPendingDrafts();
                  }}
                  aria-label="Supprimer brouillon"
                  className="text-rose-500 p-2 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-slate-500 py-2">Toutes les opérations locales sont synchronisées.</p>
        )}
      </div>
    </div>
  );
}
