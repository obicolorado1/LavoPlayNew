import { KeyRound, LogOut, Moon, Sun } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useStationData } from '../../context/StationDataContext';
import { useTheme } from '../../context/ThemeContext';
import { PWAInstallButton } from '../ui/PWAInstallButton';
import type { NavItem, NavTabId } from './NavConfig';
import { StationSwitcher } from './StationSwitcher';

interface DesktopSidebarProps {
  planName: string;
  visibleNav: NavItem[];
  activeTab: NavTabId;
  onSelectTab: (tab: NavTabId) => void;
  queuedCount: number;
  unreadSupport: number;
  isOwnerSession: boolean;
  trialDays: number;
  onOpenManagerPin: () => void;
  onOpenNewStation: () => void;
}

/** Barre latérale bureau : marque, stations, navigation, pied de profil. */
export function DesktopSidebar({
  planName,
  visibleNav,
  activeTab,
  onSelectTab,
  queuedCount,
  unreadSupport,
  isOwnerSession,
  trialDays,
  onOpenManagerPin,
  onOpenNewStation,
}: DesktopSidebarProps) {
  const { profile, activeManager, isManagerMode, logout } = useAuth();
  const { station } = useStationData();
  const { theme, toggleTheme } = useTheme();

  return (
  <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 lg:left-0 border-r border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0D131F]">
    <div className="h-16 px-6 flex items-center justify-between border-b border-slate-200 dark:border-slate-800/90">
      <span className="font-display text-xl font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0">
        LavoFlow
      </span>
      <span className="text-[10px] font-mono font-semibold text-sky-600 dark:text-sky-400">
        {planName}
      </span>
    </div>

    <StationSwitcher onOpenNewStation={onOpenNewStation} />
    <nav className="flex-1 px-3 py-3 space-y-1 overflow-y-auto" aria-label="Navigation principale">
      {visibleNav.map((item) => {
        const Icon = item.icon;
        const active = activeTab === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onSelectTab(item.id)}
            className={`w-full min-h-[42px] px-3.5 rounded-xl flex items-center justify-between gap-3 text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
              active
                ? 'bg-sky-600/12 text-sky-700 dark:text-sky-300'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            <span className="flex items-center gap-3 min-w-0">
              <Icon className="w-[18px] h-[18px] shrink-0" />
              <span className="truncate">{item.label}</span>
            </span>
            {item.id === 'queue' && queuedCount > 0 && (
              <span className="text-xs font-mono tabular-nums text-amber-600 dark:text-amber-400">
                {queuedCount}
              </span>
            )}
            {item.id === 'messages' && unreadSupport > 0 && (
              <span className="text-xs font-mono font-bold tabular-nums text-emerald-500">
                {unreadSupport}
              </span>
            )}
          </button>
        );
      })}
    </nav>

    <div className="p-4 border-t border-slate-200 dark:border-slate-800/90 space-y-2.5">
      {isOwnerSession && (
        <button
          type="button"
          onClick={onOpenManagerPin}
          className="w-full min-h-[38px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-sky-500 hover:text-sky-600 dark:hover:text-sky-400 text-xs font-medium flex items-center justify-center gap-2 cursor-pointer transition-colors"
        >
          <KeyRound className="w-3.5 h-3.5" />
          <span>Passer en Mode Gérant</span>
        </button>
      )}
      {station?.subscriptionStatus === 'TRIALING' && isOwnerSession && (
        <button
          type="button"
          onClick={() => onSelectTab('billing')}
          className="w-full p-2.5 rounded-xl bg-sky-500/10 border border-sky-500/25 text-left text-[11px] text-sky-700 dark:text-sky-300 hover:bg-sky-500/15 cursor-pointer"
        >
          Essai gratuit : <strong>{trialDays} j</strong> restant(s). Voir les forfaits →
        </button>
      )}
      <PWAInstallButton compact />
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs text-slate-500 dark:text-slate-400 truncate">
          {isManagerMode ? `PIN · ${activeManager?.displayName}` : profile?.displayName}
        </span>
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Changer de thème"
            className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={() => void logout()}
            aria-label="Déconnexion"
            className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-rose-500 cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  </aside>
  );
}
