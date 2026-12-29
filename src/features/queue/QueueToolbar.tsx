import { Plus, Search } from 'lucide-react';

export type QueueFilter = 'all' | 'assignable' | 'priority' | 'late' | 'active' | 'ready';
export type QueueSort = 'fifo' | 'priority' | 'wait';

interface QueueToolbarProps {
  pendingCount: number;
  inProgressCount: number;
  readyCount: number;
  onNewWash: () => void;
  showSearch: boolean;
  searchTerm: string;
  onSearchTermChange: (value: string) => void;
  sortBy: QueueSort;
  onSortByChange: (value: QueueSort) => void;
  filter: QueueFilter;
  onFilterChange: (filter: QueueFilter) => void;
}

/** En-tête de la file, recherche/tri et barre de filtres segmentée. */
export function QueueToolbar({
  pendingCount,
  inProgressCount,
  readyCount,
  onNewWash,
  showSearch,
  searchTerm,
  onSearchTermChange,
  sortBy,
  onSortByChange,
  filter,
  onFilterChange,
}: QueueToolbarProps) {
  return (
    <>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            File d’attente
          </h2>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            {pendingCount} en attente · {inProgressCount} en cours · {readyCount} prêt(s)
          </p>
        </div>
        <button
          type="button"
          onClick={onNewWash}
          className="min-h-[42px] px-4 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-sm font-medium inline-flex items-center gap-2 self-start sm:self-auto whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Entrée véhicule</span>
        </button>
      </div>

      {/* Search & Sort Toolbar */}
      {showSearch && (
        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={searchTerm}
              onChange={(e) => onSearchTermChange(e.target.value)}
              placeholder="Ticket, plaque, véhicule ou client…"
              className="w-full min-h-[40px] pl-10 pr-3 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>
          <select
            value={sortBy}
            onChange={(e) => onSortByChange(e.target.value as 'fifo' | 'priority' | 'wait')}
            aria-label="Trier la file"
            className="min-h-[40px] px-3 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 text-xs font-medium shrink-0"
          >
            <option value="priority">Tri : Priorité + FIFO</option>
            <option value="fifo">Tri : Ancienneté (FIFO)</option>
            <option value="wait">Tri : Temps d’attente</option>
          </select>
        </div>
      )}

      {/* Filter Segmented Bar */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
        {(
          [
            { id: 'all', label: `En attente (${pendingCount})` },
            { id: 'assignable', label: 'Affectables' },
            { id: 'priority', label: 'Prioritaires' },
            { id: 'late', label: 'En retard' },
            { id: 'active', label: `En cours (${inProgressCount})` },
            { id: 'ready', label: `Prêts (${readyCount})` },
          ] as { id: QueueFilter; label: string }[]
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => onFilterChange(tab.id)}
            className={`min-h-[38px] px-3.5 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              filter === tab.id
                ? 'bg-slate-900 dark:bg-sky-600 text-white'
                : 'bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>
    </>
  );
}
