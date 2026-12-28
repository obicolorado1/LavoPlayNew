import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { offlineDb, type PendingWashDraft } from '../lib/offlineDb';
import type {
  AuditLogEntry,
  Bay,
  CashSession,
  ChatMessage,
  Customer,
  Employee,
  InvoiceRecord,
  Payment,
  ServiceCategory,
  ServiceItem,
  ServicePackage,
  Station,
  StationManager,
  StationMember,
  SupportThread,
  VehicleCategory,
  WashOrder,
} from '../types/domain';
import { useAuth } from './AuthContext';
import { syncPendingDraftsNow } from './pendingDraftsSync';
import { hydrateStationCache } from './stationCacheHydration';
import { subscribeStationCatalog } from './stationCatalogSubscriptions';
import { subscribeStationOperations } from './stationOperationsSubscriptions';
import { subscribeStationCore, type StationSubscriptionParams } from './stationSubscriptions';

interface StationDataContextValue {
  station: Station | null;
  members: StationMember[];
  managers: StationManager[];
  internalMessages: ChatMessage[];
  supportThread: SupportThread | null;
  supportMessages: ChatMessage[];
  invoices: InvoiceRecord[];
  auditLogs: AuditLogEntry[];
  vehicleCategories: VehicleCategory[];
  serviceCategories: ServiceCategory[];
  services: ServiceItem[];
  packages: ServicePackage[];
  bays: Bay[];
  employees: Employee[];
  customers: Customer[];
  washOrders: WashOrder[];
  payments: Payment[];
  cashSessions: CashSession[];
  activeCashSession: CashSession | null;
  pendingDrafts: PendingWashDraft[];
  loading: boolean;
  syncingDrafts: boolean;
  refreshPendingDrafts: () => Promise<void>;
  syncPendingDrafts: () => Promise<{ synced: number; failed: number }>;
}

const StationDataContext = createContext<StationDataContextValue | null>(null);

/**
 * Abonnement temps réel aux données de la station active.
 * Les abonnements Firestore sont découpés en `stationSubscriptions.ts`
 * (cœur), `stationCatalogSubscriptions.ts` et
 * `stationOperationsSubscriptions.ts` ; l'hydratation cache vit dans
 * `stationCacheHydration.ts` et la synchro des brouillons dans
 * `pendingDraftsSync.ts` (Phase 8). Comportement inchangé.
 */
export function StationDataProvider({ children }: { children: ReactNode }) {
  const {
    authReady,
    user,
    activeStationId,
    actorDisplayName,
    role,
    isPlatformAdmin,
    syncActiveManagerFromList,
  } = useAuth();
  const [station, setStation] = useState<Station | null>(null);
  const [members, setMembers] = useState<StationMember[]>([]);
  const [managers, setManagers] = useState<StationManager[]>([]);
  const [internalMessages, setInternalMessages] = useState<ChatMessage[]>([]);
  const [supportThread, setSupportThread] = useState<SupportThread | null>(null);
  const [supportMessages, setSupportMessages] = useState<ChatMessage[]>([]);
  const [invoices, setInvoices] = useState<InvoiceRecord[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);
  const [vehicleCategories, setVehicleCategories] = useState<VehicleCategory[]>([]);
  const [serviceCategories, setServiceCategories] = useState<ServiceCategory[]>([]);
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [packages, setPackages] = useState<ServicePackage[]>([]);
  const [bays, setBays] = useState<Bay[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [washOrders, setWashOrders] = useState<WashOrder[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [cashSessions, setCashSessions] = useState<CashSession[]>([]);
  const [pendingDrafts, setPendingDrafts] = useState<PendingWashDraft[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncingDrafts, setSyncingDrafts] = useState(false);

  const uid = user?.uid;
  const canReadAdminData = isPlatformAdmin || role === 'OWNER' || role === 'MANAGER';
  const syncManagerRef = useRef(syncActiveManagerFromList);
  syncManagerRef.current = syncActiveManagerFromList;

  const refreshPendingDrafts = useCallback(async () => {
    if (!activeStationId) {
      setPendingDrafts([]);
      return;
    }
    const drafts = await offlineDb.pendingDrafts
      .where('stationId')
      .equals(activeStationId)
      .toArray();
    setPendingDrafts(drafts);
  }, [activeStationId]);

  useEffect(() => {
    void refreshPendingDrafts();
  }, [refreshPendingDrafts]);

  useEffect(() => {
    if (!authReady || !uid || !activeStationId) {
      setStation(null);
      setMembers([]);
      setManagers([]);
      setInternalMessages([]);
      setSupportThread(null);
      setSupportMessages([]);
      setInvoices([]);
      setAuditLogs([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    const cachePrefix = `st_${activeStationId}_`;
    hydrateStationCache({
      cachePrefix,
      setStation,
      setVehicleCategories,
      setServiceCategories,
      setServices,
      setPackages,
      setBays,
      setEmployees,
    });

    const params: StationSubscriptionParams = {
      activeStationId,
      base: `stations/${activeStationId}`,
      cachePrefix,
      canReadAdminData,
      syncManagerRef,
      setStation,
      setLoading,
      setMembers,
      setManagers,
      setInternalMessages,
      setSupportThread,
      setSupportMessages,
      setInvoices,
      setAuditLogs,
      setVehicleCategories,
      setServiceCategories,
      setServices,
      setPackages,
      setBays,
      setEmployees,
      setCustomers,
      setWashOrders,
      setPayments,
      setCashSessions,
    };
    const unsubs = [
      ...subscribeStationCore(params),
      ...subscribeStationCatalog(params),
      ...subscribeStationOperations(params),
    ];

    return () => {
      unsubs.forEach((fn) => fn());
    };
  }, [authReady, uid, activeStationId, canReadAdminData]);

  const syncPendingDrafts = useCallback(
    () =>
      syncPendingDraftsNow({
        activeStationId,
        user,
        actorDisplayName,
        syncingDrafts,
        setSyncingDrafts,
        refreshPendingDrafts,
      }),
    [activeStationId, user, actorDisplayName, syncingDrafts, refreshPendingDrafts],
  );

  const activeCashSession = cashSessions.find((s) => s.status === 'OPEN') ?? null;

  return (
    <StationDataContext.Provider
      value={{
        station,
        members,
        managers,
        internalMessages,
        supportThread,
        supportMessages,
        invoices,
        auditLogs,
        vehicleCategories,
        serviceCategories,
        services,
        packages,
        bays,
        employees,
        customers,
        washOrders,
        payments,
        cashSessions,
        activeCashSession,
        pendingDrafts,
        loading,
        syncingDrafts,
        refreshPendingDrafts,
        syncPendingDrafts,
      }}
    >
      {children}
    </StationDataContext.Provider>
  );
}

export function useStationData() {
  const ctx = useContext(StationDataContext);
  if (!ctx) throw new Error('useStationData must be used inside StationDataProvider');
  return ctx;
}
