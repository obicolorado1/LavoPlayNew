import { CreditCard, KeyRound, MessageSquare, Plus, Settings, Users } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { NotificationCenter } from '../ui/NotificationCenter';
import type { NavTabId } from './NavConfig';

interface TopHeaderProps {
  stationName: string;
  currentTitle: string;
  unreadSupport: number;
  activeTab: NavTabId;
  onSelectTab: (tab: NavTabId) => void;
  onOpenNewStation: () => void;
  onOpenManagerPin: () => void;
  onNewWash: () => void;
  canCreateOrder: boolean;
  isOwnerSession: boolean;
}

/** Barre supérieure : titre courant, raccourcis mobiles, CTA « Nouveau lavage ». */
export function TopHeader({
  stationName,
  currentTitle,
  unreadSupport,
  activeTab,
  onSelectTab,
  onOpenNewStation,
  onOpenManagerPin,
  onNewWash,
  canCreateOrder,
  isOwnerSession,
}: TopHeaderProps) {
  const { role, can } = useAuth();

  return (
  <header className="sticky top-0 z-30 h-14 lg:h-16 px-4 lg:px-8 flex items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800/90 bg-white/90 dark:bg-[#090D14]/90 backdrop-blur-md">
    <div className="flex items-center gap-2 min-w-0">
      <button
        type="button"
        onClick={onOpenNewStation}
        className="lg:hidden font-display text-base font-bold tracking-tight text-slate-900 dark:text-white truncate max-w-[140px] cursor-pointer"
        title="Changer / créer une station"
      >
        {stationName}
      </button>
      <h1 className="hidden lg:block font-display text-lg font-semibold text-slate-900 dark:text-slate-100 truncate">
        {currentTitle}
      </h1>
    </div>

    <div className="flex items-center gap-1 shrink-0">
      <NotificationCenter onNavigate={onSelectTab} />
      {['OWNER', 'MANAGER'].includes(role) && (
        <button
          type="button"
          onClick={() => onSelectTab('messages')}
          aria-label="Messages & Support"
          className={`lg:hidden relative min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl cursor-pointer ${
            activeTab === 'messages'
              ? 'bg-sky-600/15 text-sky-400'
              : 'text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <MessageSquare className="w-[18px] h-[18px]" />
          {unreadSupport > 0 && (
            <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-emerald-500" />
          )}
        </button>
      )}
      {isOwnerSession && (
        <button
          type="button"
          onClick={onOpenManagerPin}
          aria-label="Mode Gérant PIN"
          className="lg:hidden min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
        >
          <KeyRound className="w-[18px] h-[18px]" />
        </button>
      )}
      {isOwnerSession && (
        <button
          type="button"
          onClick={() => onSelectTab('billing')}
          aria-label="Abonnement"
          className={`lg:hidden min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl cursor-pointer ${
            activeTab === 'billing'
              ? 'bg-sky-600/15 text-sky-400'
              : 'text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <CreditCard className="w-[18px] h-[18px]" />
        </button>
      )}
      {['OWNER', 'MANAGER'].includes(role) && can('canManageWashers') && (
        <button
          type="button"
          onClick={() => onSelectTab('team')}
          aria-label="Équipe"
          className={`lg:hidden min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl cursor-pointer ${
            activeTab === 'team'
              ? 'bg-sky-600/15 text-sky-400'
              : 'text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <Users className="w-[18px] h-[18px]" />
        </button>
      )}
      {['OWNER', 'MANAGER'].includes(role) && can('canEditCatalog') && (
        <button
          type="button"
          onClick={() => onSelectTab('settings')}
          aria-label="Paramètres"
          className={`lg:hidden min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl cursor-pointer ${
            activeTab === 'settings'
              ? 'bg-sky-600/15 text-sky-400'
              : 'text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <Settings className="w-[18px] h-[18px]" />
        </button>
      )}
      {canCreateOrder && (
        <button
          type="button"
          onClick={onNewWash}
          className="min-h-[40px] px-3 lg:px-4 rounded-xl bg-sky-600 hover:bg-sky-500 active:scale-[0.98] text-white text-sm font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-all cursor-pointer"
        >
          <Plus className="w-4 h-4 shrink-0" />
          <span className="hidden sm:inline">Nouveau lavage</span>
          <span className="sm:hidden">Nouveau</span>
        </button>
      )}
    </div>
  </header>
  );
}
