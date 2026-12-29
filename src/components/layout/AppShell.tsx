import type { ReactNode } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useStationData } from '../../context/StationDataContext';
import {
  getStationLockMessage,
  getStationLockReason,
  getTrialDaysLeft,
  isStationSuspended,
  SAAS_PLANS,
} from '../../lib/saasPlans';
import { OfflineBanner } from '../ui/OfflineBanner';
import { DesktopSidebar } from './DesktopSidebar';
import { MobileTabBar } from './MobileTabBar';
import { NAV_ITEMS, type NavTabId } from './NavConfig';
import { ManagerSessionBanner, SuspendedBanner } from './ShellBanners';
import { TopHeader } from './TopHeader';

interface AppShellProps {
  activeTab: NavTabId;
  onSelectTab: (tab: NavTabId) => void;
  onNewWash: () => void;
  onOpenNewStation: () => void;
  onOpenManagerPin: () => void;
  onOwnerExitVerify: () => void;
  children: ReactNode;
}

/**
 * Coquille de l'application : dérive la navigation visible et les drapeaux
 * de verrouillage, puis compose les zones (barre latérale, en-tête,
 * bandeaux, barre mobile) dans des composants dédiés (Phase 8).
 */
export function AppShell({
  activeTab,
  onSelectTab,
  onNewWash,
  onOpenNewStation,
  onOpenManagerPin,
  onOwnerExitVerify,
  children,
}: AppShellProps) {
  const { role, activeManager, isManagerMode, can } = useAuth();
  const { station, washOrders, supportThread } = useStationData();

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

  const lockTitle =
    lockReason === 'TRIAL_EXPIRED'
      ? 'Essai expiré (lecture seule).'
      : lockReason === 'SUBSCRIPTION_EXPIRED'
        ? 'Abonnement expiré (lecture seule).'
        : 'Station suspendue (lecture seule).';

  return (
    <div className="min-h-screen flex bg-[#F8FAFC] dark:bg-[#090D14] text-slate-900 dark:text-slate-100">
      <DesktopSidebar
        planName={planName}
        visibleNav={visibleNav}
        activeTab={activeTab}
        onSelectTab={onSelectTab}
        queuedCount={queuedCount}
        unreadSupport={unreadSupport}
        isOwnerSession={isOwnerSession}
        trialDays={trialDays}
        onOpenManagerPin={onOpenManagerPin}
        onOpenNewStation={onOpenNewStation}
      />

      <div className="flex-1 flex flex-col min-w-0 lg:pl-64">
        <TopHeader
          stationName={station?.name || 'LavoFlow'}
          currentTitle={currentMeta?.label ?? 'LavoFlow'}
          unreadSupport={unreadSupport}
          activeTab={activeTab}
          onSelectTab={onSelectTab}
          onOpenNewStation={onOpenNewStation}
          onOpenManagerPin={onOpenManagerPin}
          onNewWash={onNewWash}
          canCreateOrder={canCreateOrder}
          isOwnerSession={isOwnerSession}
        />

        <OfflineBanner />

        {isManagerMode && activeManager && (
          <ManagerSessionBanner
            managerName={activeManager.displayName}
            managerTitle={activeManager.jobTitle}
            onOpenManagerPin={onOpenManagerPin}
            onOwnerExitVerify={onOwnerExitVerify}
          />
        )}

        {suspended && (
          <SuspendedBanner
            lockTitle={lockTitle}
            lockMessage={getStationLockMessage(station)}
            isOwnerSession={isOwnerSession}
            onGoBilling={() => onSelectTab('billing')}
          />
        )}

        <main className="flex-1 w-full max-w-7xl mx-auto px-4 lg:px-8 pt-4 lg:pt-6 pb-24 lg:pb-10">
          {children}
        </main>

        <MobileTabBar items={mobileTabs} activeTab={activeTab} onSelectTab={onSelectTab} />
      </div>
    </div>
  );
}
