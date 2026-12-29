import { Moon, RefreshCw, Sun, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { PWAInstallButton } from '../../components/ui/PWAInstallButton';
import { useAuth } from '../../context/AuthContext';
import { useStationData } from '../../context/StationDataContext';
import { useTheme } from '../../context/ThemeContext';
import { formatDateTime, formatXof } from '../../lib/format';
import { offlineDb, type SyncJournalEntry } from '../../lib/offlineDb';

/** Libellé lisible d'un statut de brouillon de synchronisation. */
function draftStatusLabel(status: string): string {
  if (status === 'FAILED') return 'Échec — en attente de reprise';
  if (status === 'SYNCING') return 'Envoi…';
  return 'En attente';
}

/**
 * Paramètres de l'application : thème, installation PWA et file de
 * synchronisation hors ligne (Phase 9) — brouillons avec statut,
 * tentatives et prochaine reprise automatique, plus le journal des
 * dernières tentatives de synchronisation.
 */
export function AppSettingsTab({ onToast }: { onToast: (msg: string) => void }) {
  const { activeStationId } = useAuth();
  const { pendingDrafts, syncingDrafts, syncPendingDrafts, refreshPendingDrafts } = useStationData();
  const { theme, toggleTheme } = useTheme();
  const [journal, setJournal] = useState<SyncJournalEntry[]>([]);

  useEffect(() => {
    if (!activeStationId) {
      setJournal([]);
      return;
    }
    let cancelled = false;
    void (async () => {
      const rows = await offlineDb.syncJournal
        .where('stationId')
        .equals(activeStationId)
        .reverse()
        .limit(8)
        .toArray();
      if (!cancelled) setJournal(rows);
    })();
    return () => {
      cancelled = true;
    };
  }, [activeStationId, pendingDrafts.length]);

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
              Reprise automatique à la reconnexion, avec délais croissants entre tentatives.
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
                  <p className="text-slate-500 truncate">
                    {draftStatusLabel(d.syncStatus)} · {d.attempts} tentative(s)
                    {d.nextAttemptAtMs ? ` · reprise auto ${formatDateTime(d.nextAttemptAtMs)}` : ''}
                  </p>
                  {d.lastError && <p className="text-rose-500 truncate">{d.lastError}</p>}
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

        {journal.length > 0 && (
          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
            <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              Journal de synchronisation (récent)
            </p>
            <div className="divide-y divide-slate-100 dark:divide-slate-800/70 text-[11px]">
              {journal.map((entry) => (
                <div key={entry.id} className="py-1.5 flex items-center justify-between gap-2">
                  <span
                    className={`font-semibold shrink-0 ${
                      entry.result === 'SYNCED' ? 'text-emerald-500' : 'text-rose-500'
                    }`}
                  >
                    {entry.result === 'SYNCED' ? 'Synchronisé' : 'Échec'}
                  </span>
                  <span className="text-slate-500 truncate">
                    {entry.error || `Tentative ${entry.attempts}`}
                  </span>
                  <span className="font-mono tabular-nums text-slate-400 shrink-0">
                    {formatDateTime(entry.atMs)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
