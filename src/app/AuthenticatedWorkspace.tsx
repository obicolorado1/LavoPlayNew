import { AnimatePresence, motion } from 'motion/react';
import { Suspense, useCallback, useEffect, useState } from 'react';
import { AppShell } from '../components/layout/AppShell';
import { NAV_ITEMS, type NavTabId } from '../components/layout/NavConfig';
import { useAuth } from '../context/AuthContext';
import { useStationData } from '../context/StationDataContext';
import {
  BaysView,
  BillingView,
  CashRegisterView,
  CustomersView,
  DashboardView,
  DispatchCenterView,
  MessagesView,
  QueueView,
  SettingsView,
  StationOnboarding,
  TeamView,
  ViewFallback,
} from './lazyViews';
import { WorkspaceModals } from './WorkspaceModals';

/**
 * Espace de travail authentifié d'une station : onglet actif, gardes de
 * navigation par rôle/permission, vues lazy et modales transverses.
 */
export function AuthenticatedWorkspace() {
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
    const firstAllowed = allowed[0];
    if (firstAllowed && !allowed.some((i) => i.id === activeTab)) {
      setActiveTab(firstAllowed.id);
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

      <WorkspaceModals
        stationModalOpen={stationModalOpen}
        onCloseStationModal={() => setStationModalOpen(false)}
        pinModalOpen={pinModalOpen}
        onClosePinModal={() => setPinModalOpen(false)}
        onManagerUnlocked={(name) => showToast(`Session Gérant ouverte : ${name}`)}
        newWashOpen={newWashOpen}
        onCloseNewWash={() => setNewWashOpen(false)}
        detailOrderId={detailOrderId}
        onCloseDetail={() => setDetailOrderId(null)}
        onOpenAssign={(id) => setAssignOrderId(id)}
        assigningOrder={assigningOrder}
        onCloseAssign={() => setAssignOrderId(null)}
        onToast={showToast}
      />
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
