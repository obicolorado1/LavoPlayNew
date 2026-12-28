import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { Suspense, lazy, useCallback, useEffect, useState } from 'react';
import { AppShell } from './components/layout/AppShell';
import { NAV_ITEMS, type NavTabId } from './components/layout/NavConfig';
import { ErrorBoundary } from './components/ui/ErrorBoundary';
import { AuthProvider, useAuth } from './context/AuthContext';
import { StationDataProvider, useStationData } from './context/StationDataContext';
import { ThemeProvider } from './context/ThemeContext';
import { AuthScreen } from './features/auth/AuthScreen';

// Vues et modales chargées à la demande (React.lazy) : le chunk initial ne
// contient que le shell, l'auth et le contexte station. Les chunks lazy sont
// toujours précachés par le service worker (workbox globPatterns), donc le
// hors-ligne reste complet après la première installation.
const WebmasterPortal = lazy(() =>
  import('./features/admin/WebmasterPortal').then((m) => ({ default: m.WebmasterPortal })),
);
const StationOnboarding = lazy(() =>
  import('./features/onboarding/StationOnboarding').then((m) => ({
    default: m.StationOnboarding,
  })),
);
const DashboardView = lazy(() =>
  import('./features/dashboard/DashboardView').then((m) => ({ default: m.DashboardView })),
);
const QueueView = lazy(() =>
  import('./features/queue/QueueView').then((m) => ({ default: m.QueueView })),
);
const DispatchCenterView = lazy(() =>
  import('./features/dispatch/DispatchCenterView').then((m) => ({
    default: m.DispatchCenterView,
  })),
);
const BaysView = lazy(() =>
  import('./features/bays/BaysView').then((m) => ({ default: m.BaysView })),
);
const CustomersView = lazy(() =>
  import('./features/customers/CustomersView').then((m) => ({ default: m.CustomersView })),
);
const TeamView = lazy(() => import('./features/team/TeamView').then((m) => ({ default: m.TeamView })));
const CashRegisterView = lazy(() =>
  import('./features/cash/CashRegisterView').then((m) => ({ default: m.CashRegisterView })),
);
const MessagesView = lazy(() =>
  import('./features/messages/MessagesView').then((m) => ({ default: m.MessagesView })),
);
const BillingView = lazy(() =>
  import('./features/billing/BillingView').then((m) => ({ default: m.BillingView })),
);
const SettingsView = lazy(() =>
  import('./features/settings/SettingsView').then((m) => ({ default: m.SettingsView })),
);
const ManagerPinModal = lazy(() =>
  import('./features/managers/ManagerPinModal').then((m) => ({ default: m.ManagerPinModal })),
);
const NewWashWizard = lazy(() =>
  import('./features/new-wash/NewWashWizard').then((m) => ({ default: m.NewWashWizard })),
);
const WashOrderDetailModal = lazy(() =>
  import('./features/wash-orders/WashOrderDetailModal').then((m) => ({
    default: m.WashOrderDetailModal,
  })),
);
const AllocationModal = lazy(() =>
  import('./features/queue/AllocationModal').then((m) => ({ default: m.AllocationModal })),
);

const WEBMASTER_PATH = '/webmaster';

function checkIsWebmasterRoute(): boolean {
  const path = window.location.pathname.replace(/\/+$/, '');
  const hash = window.location.hash.replace(/\/+$/, '');
  return path === WEBMASTER_PATH || path.startsWith(`${WEBMASTER_PATH}/`) || hash === `#${WEBMASTER_PATH}`;
}

/** Fallback affiché pendant le chargement d'un chunk de vue (premier passage réseau). */
function ViewFallback() {
  return (
    <div className="min-h-[40vh] flex items-center justify-center">
      <div className="space-y-3 text-center">
        <div className="w-8 h-8 mx-auto rounded-full border-2 border-sky-500 border-t-transparent animate-spin" />
        <p className="text-sm text-slate-500 dark:text-slate-400">Chargement…</p>
      </div>
    </div>
  );
}

function AuthenticatedWorkspace() {
  const {
    activeStationId,
    pendingInviteCode,
    role,
    isManagerMode,
    can,
    exitManagerSessionWithOwnerVerify,
  } = useAuth();
  const { loading, washOrders } = useStationData();
  const [activeTab, setActiveTab] = useState<NavTabId>('dashboard');
  const [newWashOpen, setNewWashOpen] = useState(false);
  const [stationModalOpen, setStationModalOpen] = useState(false);
  const [pinModalOpen, setPinModalOpen] = useState(false);
  const [detailOrderId, setDetailOrderId] = useState<string | null>(null);
  const [assignOrderId, setAssignOrderId] = useState<string | null>(null);
  const [toast, setToast] = useState('');

  useEffect(() => {
    if (pendingInviteCode && activeStationId) {
      setStationModalOpen(true);
    }
  }, [pendingInviteCode, activeStationId]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(''), 3200);
  }, []);

  // Redirect automatically if Manager permissions revoke access to the active tab
  useEffect(() => {
    const allowed = NAV_ITEMS.filter((item) => {
      if (item.ownerOnly && isManagerMode) return false;
      if (!item.allowedRoles.includes(role)) return false;
      if (isManagerMode && item.requiredPermission && !can(item.requiredPermission)) return false;
      return true;
    });
    if (allowed.length > 0 && !allowed.some((i) => i.id === activeTab)) {
      setActiveTab(allowed[0].id);
    }
  }, [activeTab, can, isManagerMode, role]);

  const handleOwnerExitVerify = useCallback(async () => {
    const ok = await exitManagerSessionWithOwnerVerify();
    if (ok) {
      showToast('Retour en mode Propriétaire confirmé.');
    } else {
      showToast('Vérification Google du propriétaire annulée ou refusée.');
    }
  }, [exitManagerSessionWithOwnerVerify, showToast]);

  if (!activeStationId) {
    return (
      <Suspense fallback={<ViewFallback />}>
        <StationOnboarding />
      </Suspense>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC] dark:bg-[#090D14]">
        <div className="space-y-3 text-center">
          <div className="w-8 h-8 mx-auto rounded-full border-2 border-sky-500 border-t-transparent animate-spin" />
          <p className="text-sm text-slate-500 dark:text-slate-400">Chargement de la station…</p>
        </div>
      </div>
    );
  }

  const assigningOrder = assignOrderId
    ? washOrders.find((o) => o.id === assignOrderId) ?? null
    : null;

  return (
    <AppShell
      activeTab={activeTab}
      onSelectTab={setActiveTab}
      onNewWash={() => setNewWashOpen(true)}
      onOpenNewStation={() => setStationModalOpen(true)}
      onOpenManagerPin={() => setPinModalOpen(true)}
      onOwnerExitVerify={() => void handleOwnerExitVerify()}
    >
      <AnimatePresence mode="wait">
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
        >
          <Suspense fallback={<ViewFallback />}>
            {activeTab === 'dashboard' && (
              <DashboardView
                onNavigate={setActiveTab}
                onOpenOrder={setDetailOrderId}
                onNewWash={() => setNewWashOpen(true)}
              />
            )}
            {activeTab === 'queue' && (
              <QueueView
                onOpenOrder={setDetailOrderId}
                onNewWash={() => setNewWashOpen(true)}
                onToast={showToast}
              />
            )}
            {activeTab === 'dispatch' && <DispatchCenterView onToast={showToast} />}
            {activeTab === 'bays' && (
              <BaysView onOpenOrder={setDetailOrderId} onToast={showToast} />
            )}
            {activeTab === 'customers' && (
              <CustomersView onOpenOrder={setDetailOrderId} onToast={showToast} />
            )}
            {activeTab === 'team' && <TeamView onToast={showToast} />}
            {activeTab === 'cash' && <CashRegisterView onToast={showToast} />}
            {activeTab === 'messages' && <MessagesView onToast={showToast} />}
            {activeTab === 'billing' && role === 'OWNER' && !isManagerMode && (
              <BillingView onToast={showToast} />
            )}
            {activeTab === 'settings' && <SettingsView onToast={showToast} />}
          </Suspense>
        </motion.div>
      </AnimatePresence>

      {stationModalOpen && (
        <Suspense fallback={null}>
          <StationOnboarding onClose={() => setStationModalOpen(false)} />
        </Suspense>
      )}

      {pinModalOpen && (
        <Suspense fallback={null}>
          <ManagerPinModal
            open={pinModalOpen}
            onClose={() => setPinModalOpen(false)}
            onUnlocked={(name) => showToast(`Session Gérant ouverte : ${name}`)}
          />
        </Suspense>
      )}

      {newWashOpen && (
        <Suspense fallback={null}>
          <NewWashWizard
            open={newWashOpen}
            onClose={() => setNewWashOpen(false)}
            onCreated={showToast}
          />
        </Suspense>
      )}

      {detailOrderId && (
        <Suspense fallback={null}>
          <WashOrderDetailModal
            orderId={detailOrderId}
            onClose={() => setDetailOrderId(null)}
            onOpenAssign={(id) => setAssignOrderId(id)}
            onToast={showToast}
          />
        </Suspense>
      )}

      {assigningOrder && (
        <Suspense fallback={null}>
          <AllocationModal
            order={assigningOrder}
            onClose={() => setAssignOrderId(null)}
            onAssigned={showToast}
          />
        </Suspense>
      )}

      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            className="fixed bottom-20 lg:bottom-6 right-4 left-4 sm:left-auto z-50 px-4 py-3 rounded-xl bg-slate-900 dark:bg-sky-600 text-white text-sm font-medium shadow-xl sm:max-w-sm"
          >
            {toast}
          </motion.div>
        )}
      </AnimatePresence>
    </AppShell>
  );
}

function AppGate() {
  const { user, authReady } = useAuth();
  const [isWebmasterRoute, setIsWebmasterRoute] = useState<boolean>(() => checkIsWebmasterRoute());

  useEffect(() => {
    const sync = () => setIsWebmasterRoute(checkIsWebmasterRoute());
    window.addEventListener('popstate', sync);
    window.addEventListener('hashchange', sync);
    return () => {
      window.removeEventListener('popstate', sync);
      window.removeEventListener('hashchange', sync);
    };
  }, []);

  const exitWebmaster = useCallback(() => {
    window.history.pushState({}, '', '/');
    setIsWebmasterRoute(false);
  }, []);

  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#090D14]">
        <div className="w-8 h-8 rounded-full border-2 border-sky-500 border-t-transparent animate-spin" />
      </div>
    );
  }

  // Dedicated webmaster SaaS admin route (/webmaster or #/webmaster)
  if (isWebmasterRoute) {
    return (
      <Suspense fallback={<ViewFallback />}>
        <WebmasterPortal onExitToApp={exitWebmaster} />
      </Suspense>
    );
  }

  if (!user) {
    return <AuthScreen />;
  }

  return (
    <StationDataProvider>
      <AuthenticatedWorkspace />
    </StationDataProvider>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <MotionConfig reducedMotion="user">
          <AuthProvider>
            <AppGate />
          </AuthProvider>
        </MotionConfig>
      </ThemeProvider>
    </ErrorBoundary>
  );
}
