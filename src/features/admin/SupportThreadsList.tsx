import { Headset } from 'lucide-react';
import { formatDateTime } from '../../lib/format';
import type { SupportThread } from '../../types/domain';

interface SupportThreadsListProps {
  threads: SupportThread[];
  selectedId: string;
  onSelect: (threadId: string) => void;
}

/** Liste des fils clients du support (non-lus admin et statut de chaque ticket). */
export function SupportThreadsList({ threads, selectedId, onSelect }: SupportThreadsListProps) {
  return (
    <aside className="rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col max-h-[680px]">
      <div className="px-4 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Headset className="w-4 h-4 text-sky-500" />
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
            Fils clients ({threads.length})
          </h3>
        </div>
      </div>
      <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
        {threads.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500">
            Aucune demande de support pour le moment.
          </div>
        ) : (
          threads.map((t) => {
            const selected = t.id === selectedId;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => onSelect(t.id)}
                className={`w-full p-3.5 text-left transition-colors cursor-pointer space-y-1 ${
                  selected
                    ? 'bg-sky-500/12 border-l-2 border-l-sky-500'
                    : 'hover:bg-slate-50 dark:hover:bg-slate-800/60'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                    {t.stationName}
                  </span>
                  {t.unreadForAdmin > 0 ? (
                    <span className="text-xs font-mono font-bold text-amber-500 shrink-0">
                      {t.unreadForAdmin}
                    </span>
                  ) : (
                    <span
                      className={`text-[11px] font-medium shrink-0 ${
                        t.status === 'RESOLVED' ? 'text-emerald-500' : 'text-slate-400'
                      }`}
                    >
                      {t.status === 'RESOLVED' ? 'Résolu' : 'Ouvert'}
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                  {t.lastMessage}
                </p>
                <p className="text-[10px] font-mono tabular-nums text-slate-400">
                  {t.ownerName} · {formatDateTime(t.lastMessageAtMs)}
                </p>
              </button>
            );
          })
        )}
      </div>
    </aside>
  );
}
