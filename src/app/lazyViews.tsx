import { lazy } from 'react';

// Vues et modales chargées à la demande (React.lazy) : le chunk initial ne
// contient que le shell, l'auth et le contexte station. Les chunks lazy sont
// toujours précachés par le service worker (workbox globPatterns), donc le
// hors-ligne reste complet après la première installation.
export const WebmasterPortal = lazy(() =>
  import('../features/admin/WebmasterPortal').then((m) => ({ default: m.WebmasterPortal })),
);
export const StationOnboarding = lazy(() =>
  import('../features/onboarding/StationOnboarding').then((m) => ({
    default: m.StationOnboarding,
  })),
);
export const DashboardView = lazy(() =>
  import('../features/dashboard/DashboardView').then((m) => ({ default: m.DashboardView })),
);
export const QueueView = lazy(() =>
  import('../features/queue/QueueView').then((m) => ({ default: m.QueueView })),
);
export const DispatchCenterView = lazy(() =>
  import('../features/dispatch/DispatchCenterView').then((m) => ({
    default: m.DispatchCenterView,
  })),
);
export const BaysView = lazy(() =>
  import('../features/bays/BaysView').then((m) => ({ default: m.BaysView })),
);
export const CustomersView = lazy(() =>
  import('../features/customers/CustomersView').then((m) => ({ default: m.CustomersView })),
);
export const TeamView = lazy(() => import('../features/team/TeamView').then((m) => ({ default: m.TeamView })));
export const CashRegisterView = lazy(() =>
  import('../features/cash/CashRegisterView').then((m) => ({ default: m.CashRegisterView })),
);
export const MessagesView = lazy(() =>
  import('../features/messages/MessagesView').then((m) => ({ default: m.MessagesView })),
);
export const BillingView = lazy(() =>
  import('../features/billing/BillingView').then((m) => ({ default: m.BillingView })),
);
export const SettingsView = lazy(() =>
  import('../features/settings/SettingsView').then((m) => ({ default: m.SettingsView })),
);
export const ManagerPinModal = lazy(() =>
  import('../features/managers/ManagerPinModal').then((m) => ({ default: m.ManagerPinModal })),
);
export const NewWashWizard = lazy(() =>
  import('../features/new-wash/NewWashWizard').then((m) => ({ default: m.NewWashWizard })),
);
export const WashOrderDetailModal = lazy(() =>
  import('../features/wash-orders/WashOrderDetailModal').then((m) => ({
    default: m.WashOrderDetailModal,
  })),
);
export const AllocationModal = lazy(() =>
  import('../features/queue/AllocationModal').then((m) => ({ default: m.AllocationModal })),
);

export const WEBMASTER_PATH = '/webmaster';

export function checkIsWebmasterRoute(): boolean {
  const path = window.location.pathname.replace(/\/+$/, '');
  const hash = window.location.hash.replace(/\/+$/, '');
  return path === WEBMASTER_PATH || path.startsWith(`${WEBMASTER_PATH}/`) || hash === `#${WEBMASTER_PATH}`;
}

/** Fallback affiché pendant le chargement d'un chunk de vue (premier passage réseau). */
export function ViewFallback() {
  return (
    <div className="min-h-[40vh] flex items-center justify-center">
      <div className="space-y-3 text-center">
        <div className="w-8 h-8 mx-auto rounded-full border-2 border-sky-500 border-t-transparent animate-spin" />
        <p className="text-sm text-slate-500 dark:text-slate-400">Chargement…</p>
      </div>
    </div>
  );
}
