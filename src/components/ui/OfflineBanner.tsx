import { RefreshCw, WifiOff } from 'lucide-react';
import { useState } from 'react';
import { useStationData } from '../../context/StationDataContext';
import { useOnlineStatus } from '../../hooks/useOnlineStatus';

export function OfflineBanner() {
  const isOnline = useOnlineStatus();
  const { pendingDrafts, syncingDrafts, syncPendingDrafts } = useStationData();
  const [feedback, setFeedback] = useState('');

  const failedCount = pendingDrafts.filter((d) => d.syncStatus === 'FAILED').length;

  if (isOnline && pendingDrafts.length === 0 && !feedback) return null;

  const handleSync = async () => {
    const res = await syncPendingDrafts();
    setFeedback(
      res.failed > 0
        ? `${res.synced} synchronisé(s), ${res.failed} en échec.`
        : `${res.synced} brouillon(s) envoyé(s) dans la file.`,
    );
    window.setTimeout(() => setFeedback(''), 3500);
  };

  return (
    <div className="px-4 py-2 bg-amber-500/15 border-b border-amber-500/30 text-amber-800 dark:text-amber-300 text-xs flex flex-wrap items-center justify-between gap-2">
      <div className="flex items-center gap-2 min-w-0">
        {!isOnline && <WifiOff className="w-4 h-4 shrink-0" />}
        <span className="truncate">
          {!isOnline
            ? 'Hors ligne — Catalogue en cache actif. Les nouveaux tickets sont enregistrés en brouillon local.'
            : feedback ||
              (failedCount > 0
                ? `${pendingDrafts.length} brouillon(s) en attente · ${failedCount} en échec — détail dans Paramètres.`
                : `${pendingDrafts.length} brouillon(s) hors ligne prêt(s) à synchroniser.`)}
        </span>
      </div>
      {isOnline && pendingDrafts.length > 0 && (
        <button
          type="button"
          onClick={() => void handleSync()}
          disabled={syncingDrafts}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-medium whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${syncingDrafts ? 'animate-spin' : ''}`} />
          <span>Synchroniser</span>
        </button>
      )}
    </div>
  );
}
