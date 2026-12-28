import {
  AlertTriangle,
  Building2,
  Check,
  ChevronDown,
  CreditCard,
  KeyRound,
  LogOut,
  MessageSquare,
  Moon,
  Plus,
  Settings,
  ShieldCheck,
  Sun,
  Users,
} from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useStationData } from '../../context/StationDataContext';
import { useTheme } from '../../context/ThemeContext';
import {
  getStationLockMessage,
  getStationLockReason,
  getTrialDaysLeft,
  isStationSuspended,
  SAAS_PLANS,
} from '../../lib/saasPlans';
import { ROLE_LABEL } from '../../services/washWorkflowService';
import { NotificationCenter } from '../ui/NotificationCenter';
import { OfflineBanner } from '../ui/OfflineBanner';
import { PWAInstallButton } from '../ui/PWAInstallButton';
import { NAV_ITEMS, type NavTabId } from './NavConfig';

interface AppShellProps {
  activeTab: NavTabId;
  onSelectTab: (tab: NavTabId) => void;
  onNewWash: () => void;
  onOpenNewStation: () => void;
  onOpenManagerPin: () => void;
  onOwnerExitVerify: () => void;
  children: ReactNode;
}

export function AppShell({
  activeTab,
  onSelectTab,
  onNewWash,
  onOpenNewStation,
  onOpenManagerPin,
  onOwnerExitVerify,
  children,
}: AppShellProps) {
  const {
    profile,
    userStations,
    activeStationId,
    role,
    activeManager,
    isManagerMode,
    can,
    selectStation,
    logout,
  } = useAuth();
  const { station, washOrders, supportThread } = useStationData();
  const { theme, toggleTheme } = useTheme();
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const switcherRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (switcherRef.current && !switcherRef.current.contains(e.target as Node)) {
        setSwitcherOpen(false);
      }
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, []);

  const visibleNav = NAV_ITEMS.filter((item) => {
    if (item.ownerOnly && isManagerMode) return false;
    if (!item.allowedRoles.includes(role)) return false;
    if (isManagerMode && item.requiredPermission && !can(item.requiredPermission)) return false;
    return true;
  });

  const mobileTabs = visibleNav.filter((i) => i.mobilePrimary).slice(0, 5);
  const queuedCount = washOrders.filter((o) => o.status === 'QUEUED').length;
  const unreadSupport = can('canContactSupport') ? supportThread?.unreadForStation ?? 0 : 0;
  const currentMeta = visibleNav.find((i) => i.id === activeTab) ?? visibleNav[0];
  const lockReason = getStationLockReason(station);
  const suspended = isStationSuspended(station);
  const trialDays = getTrialDaysLeft(station);
  const planName = SAAS_PLANS[station?.planId ?? 'FREE_TRIAL']?.name ?? 'Essai gratuit';
  const canCreateOrder =
    !suspended &&
    ['OWNER', 'MANAGER', 'RECEPTIONIST'].includes(role) &&
    can('canCreateOrder');
  const isOwnerSession = role === 'OWNER' && !isManagerMode;

  return (
    <div className="min-h-screen flex bg-[#F8FAFC] dark:bg-[#090D14] text-slate-900 dark:text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 lg:left-0 border-r border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0D131F]">
        <div className="h-16 px-6 flex items-center justify-between border-b border-slate-200 dark:border-slate-800/90">
          <span className="font-display text-xl font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0">
            LavoFlow
          </span>
          <span className="text-[10px] font-mono font-semibold text-sky-600 dark:text-sky-400">
            {planName}
          </span>
        </div>

        {/* Multi-tenant Station Switcher */}
        <div className="px-3 py-3 border-b border-slate-200/80 dark:border-slate-800/70" ref={switcherRef}>
          <div className="relative">
            <button
              type="button"
              onClick={() => setSwitcherOpen((v) => !v)}
              className="w-full p-2.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800/70 flex items-center justify-between gap-2 text-left cursor-pointer transition-colors"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                {station?.logoUrl ? (
                  <img
                    src={station.logoUrl}
                    alt=""
                    className="h-8 w-8 rounded-lg object-contain shrink-0 bg-white p-0.5"
                  />
                ) : (
                  <Building2 className="w-4 h-4 text-sky-500 shrink-0" />
                )}
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                    {station?.name || 'Ma station'}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                    {isManagerMode
                      ? `${activeManager?.jobTitle || 'Gérant'} (PIN)`
                      : `${station?.commune || station?.city || 'Côte d’Ivoire'} · ${ROLE_LABEL[role]}`}
                  </p>
                </div>
              </div>
              <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
            </button>

            {switcherOpen && (
              <div className="absolute left-0 right-0 mt-1.5 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-700 shadow-2xl overflow-hidden z-50">
                <div className="max-h-52 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                  {userStations.map((st) => (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => {
                        selectStation(st.id);
                        setSwitcherOpen(false);
                      }}
                      className="w-full px-3 py-2.5 flex items-center justify-between gap-2 text-left text-xs hover:bg-slate-50 dark:hover:bg-slate-800/70 cursor-pointer"
                    >
                      <span className="truncate font-medium">{st.name}</span>
                      {st.id === activeStationId && (
                        <Check className="w-3.5 h-3.5 text-sky-500 shrink-0" />
                      )}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSwitcherOpen(false);
                    onOpenNewStation();
                  }}
                  className="w-full px-3 py-2.5 border-t border-slate-200 dark:border-slate-800 flex items-center gap-2 text-xs font-semibold text-sky-600 dark:text-sky-400 hover:bg-sky-500/10 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Créer ou rejoindre</span>
                </button>
              </div>
            )}
          </div>
        </div>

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

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0 lg:pl-64">
        <header className="sticky top-0 z-30 h-14 lg:h-16 px-4 lg:px-8 flex items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800/90 bg-white/90 dark:bg-[#090D14]/90 backdrop-blur-md">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={onOpenNewStation}
              className="lg:hidden font-display text-base font-bold tracking-tight text-slate-900 dark:text-white truncate max-w-[140px] cursor-pointer"
              title="Changer / créer une station"
            >
              {station?.name || 'LavoFlow'}
            </button>
            <h1 className="hidden lg:block font-display text-lg font-semibold text-slate-900 dark:text-slate-100 truncate">
              {currentMeta?.label ?? 'LavoFlow'}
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

        <OfflineBanner />

        {isManagerMode && activeManager && (
          <div className="px-4 lg:px-8 py-2.5 bg-amber-500/15 border-b border-amber-500/30 text-amber-900 dark:text-amber-200 text-xs flex flex-wrap items-center justify-between gap-2">
            <span className="flex items-center gap-2 font-medium min-w-0">
              <KeyRound className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
              <span className="truncate">
                Session Gérant : <strong>{activeManager.displayName}</strong> ·{' '}
                {activeManager.jobTitle}
              </span>
            </span>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={onOpenManagerPin}
                className="min-h-[30px] px-2.5 rounded-lg border border-amber-600/40 font-medium hover:bg-amber-500/20 cursor-pointer"
              >
                Changer PIN
              </button>
              <button
                type="button"
                onClick={onOwnerExitVerify}
                className="min-h-[30px] px-2.5 rounded-lg bg-slate-900 dark:bg-sky-600 text-white font-semibold inline-flex items-center gap-1 cursor-pointer"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Mode Propriétaire</span>
              </button>
            </div>
          </div>
        )}

        {suspended && (
          <div className="px-4 lg:px-8 py-2.5 bg-rose-600 text-white text-xs flex flex-wrap items-center justify-between gap-2">
            <span className="flex items-center gap-2 font-medium">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>
                {lockReason === 'TRIAL_EXPIRED'
                  ? 'Essai expiré (lecture seule).'
                  : lockReason === 'SUBSCRIPTION_EXPIRED'
                    ? 'Abonnement expiré (lecture seule).'
                    : 'Station suspendue (lecture seule).'}{' '}
                {getStationLockMessage(station)}
              </span>
            </span>
            {isOwnerSession && (
              <button
                type="button"
                onClick={() => onSelectTab('billing')}
                className="underline font-semibold cursor-pointer"
              >
                Régulariser l’abonnement
              </button>
            )}
          </div>
        )}

        <main className="flex-1 w-full max-w-7xl mx-auto px-4 lg:px-8 pt-4 lg:pt-6 pb-24 lg:pb-10">
          {children}
        </main>

        {/* Mobile Bottom Tab Bar */}
        <nav
          aria-label="Navigation mobile"
          className="lg:hidden fixed bottom-0 inset-x-0 z-40 flex items-center justify-around h-16 pb-safe border-t border-slate-200 dark:border-slate-800/90 bg-white/95 dark:bg-[#0D131F]/95 backdrop-blur-md"
        >
          {mobileTabs.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`flex-1 flex flex-col items-center justify-center gap-0.5 min-h-[44px] cursor-pointer transition-colors ${
                  active ? 'text-sky-600 dark:text-sky-400' : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                <Icon className="w-5 h-5" strokeWidth={active ? 2.3 : 1.8} />
                <span className="text-[10px] font-medium whitespace-nowrap">
                  {item.shortLabel}
                </span>
              </button>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
