import {
  collection,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
} from 'firebase/firestore';
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { offlineDb, readCache, saveCache, type PendingWashDraft } from '../lib/offlineDb';
import { createWashOrderAtomic } from '../services/operationsRepository';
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
    void (async () => {
      const [cSt, cVc, cSc, cSrv, cPkg, cBays, cEmp] = await Promise.all([
        readCache<Station>(`${cachePrefix}station`),
        readCache<VehicleCategory[]>(`${cachePrefix}vc`),
        readCache<ServiceCategory[]>(`${cachePrefix}sc`),
        readCache<ServiceItem[]>(`${cachePrefix}srv`),
        readCache<ServicePackage[]>(`${cachePrefix}pkg`),
        readCache<Bay[]>(`${cachePrefix}bays`),
        readCache<Employee[]>(`${cachePrefix}emp`),
      ]);
      if (cSt) setStation(cSt);
      if (cVc) setVehicleCategories(cVc);
      if (cSc) setServiceCategories(cSc);
      if (cSrv) setServices(cSrv);
      if (cPkg) setPackages(cPkg);
      if (cBays) setBays(cBays);
      if (cEmp) setEmployees(cEmp);
    })();

    const base = `stations/${activeStationId}`;
    const unsubs: (() => void)[] = [];

    unsubs.push(
      onSnapshot(
        doc(db, 'stations', activeStationId),
        (snap) => {
          if (snap.exists()) {
            const st = { id: snap.id, ...(snap.data() as Omit<Station, 'id'>) };
            setStation(st);
            void saveCache(`${cachePrefix}station`, st);
          }
          setLoading(false);
        },
        (err) => handleFirestoreError(err, OperationType.GET, base),
      ),
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, base, 'members'), limit(40)),
        (snap) => {
          setMembers(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<StationMember, 'id'>) })));
        },
        (err) => handleFirestoreError(err, OperationType.LIST, `${base}/members`),
      ),
    );

    if (canReadAdminData) {
      unsubs.push(
        onSnapshot(
          query(collection(db, base, 'invoices'), orderBy('issuedAtMs', 'desc'), limit(30)),
          (snap) => {
            setInvoices(
              snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<InvoiceRecord, 'id'>) })),
            );
          },
          () => {
            setInvoices([]);
          },
        ),
      );
      unsubs.push(
        onSnapshot(
          query(collection(db, base, 'auditLogs'), orderBy('createdAtMs', 'desc'), limit(60)),
          (snap) => {
            setAuditLogs(
              snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AuditLogEntry, 'id'>) })),
            );
          },
          () => {
            setAuditLogs([]);
          },
        ),
      );
      unsubs.push(
        onSnapshot(
          query(collection(db, base, 'managers'), limit(30)),
          (snap) => {
            const rows = snap.docs
              .map((d) => ({ id: d.id, ...(d.data() as Omit<StationManager, 'id'>) }))
              .sort((a, b) => a.displayName.localeCompare(b.displayName));
            setManagers(rows);
            syncManagerRef.current(rows);
          },
          () => {
            setManagers([]);
          },
        ),
      );
      unsubs.push(
        onSnapshot(
          query(collection(db, base, 'internalMessages'), orderBy('createdAtMs', 'asc'), limit(120)),
          (snap) => {
            setInternalMessages(
              snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ChatMessage, 'id'>) })),
            );
          },
          () => {
            setInternalMessages([]);
          },
        ),
      );
      unsubs.push(
        onSnapshot(
          doc(db, 'supportThreads', activeStationId),
          (snap) => {
            if (snap.exists()) {
              setSupportThread({
                id: snap.id,
                ...(snap.data() as Omit<SupportThread, 'id'>),
              });
            } else {
              setSupportThread(null);
            }
          },
          () => {
            setSupportThread(null);
          },
        ),
      );
      unsubs.push(
        onSnapshot(
          query(
            collection(db, 'supportThreads', activeStationId, 'messages'),
            orderBy('createdAtMs', 'asc'),
            limit(120),
          ),
          (snap) => {
            setSupportMessages(
              snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ChatMessage, 'id'>) })),
            );
          },
          () => {
            setSupportMessages([]);
          },
        ),
      );
    } else {
      setInvoices([]);
      setAuditLogs([]);
      setManagers([]);
      setInternalMessages([]);
      setSupportThread(null);
      setSupportMessages([]);
    }

    unsubs.push(
      onSnapshot(
        query(collection(db, base, 'vehicleCategories'), orderBy('sortOrder'), limit(30)),
        (snap) => {
          const rows = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<VehicleCategory, 'id'>) }));
          setVehicleCategories(rows);
          void saveCache(`${cachePrefix}vc`, rows);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, `${base}/vehicleCategories`),
      ),
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, base, 'serviceCategories'), orderBy('sortOrder'), limit(30)),
        (snap) => {
          const rows = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ServiceCategory, 'id'>) }));
          setServiceCategories(rows);
          void saveCache(`${cachePrefix}sc`, rows);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, `${base}/serviceCategories`),
      ),
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, base, 'services'), limit(60)),
        (snap) => {
          const rows = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ServiceItem, 'id'>) }));
          setServices(rows);
          void saveCache(`${cachePrefix}srv`, rows);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, `${base}/services`),
      ),
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, base, 'packages'), limit(30)),
        (snap) => {
          const rows = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ServicePackage, 'id'>) }));
          setPackages(rows);
          void saveCache(`${cachePrefix}pkg`, rows);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, `${base}/packages`),
      ),
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, base, 'bays'), limit(30)),
        (snap) => {
          const rows = snap.docs
            .map((d) => ({ id: d.id, ...(d.data() as Omit<Bay, 'id'>) }))
            .sort((a, b) => a.code.localeCompare(b.code));
          setBays(rows);
          void saveCache(`${cachePrefix}bays`, rows);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, `${base}/bays`),
      ),
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, base, 'employees'), limit(40)),
        (snap) => {
          const rows = snap.docs
            .map((d) => ({ id: d.id, ...(d.data() as Omit<Employee, 'id'>) }))
            .sort((a, b) => a.firstName.localeCompare(b.firstName));
          setEmployees(rows);
          void saveCache(`${cachePrefix}emp`, rows);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, `${base}/employees`),
      ),
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, base, 'customers'), limit(80)),
        (snap) => {
          setCustomers(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Customer, 'id'>) })));
        },
        (err) => handleFirestoreError(err, OperationType.LIST, `${base}/customers`),
      ),
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, base, 'washOrders'), orderBy('arrivalAtMs', 'desc'), limit(120)),
        (snap) => {
          setWashOrders(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<WashOrder, 'id'>) })));
        },
        (err) => handleFirestoreError(err, OperationType.LIST, `${base}/washOrders`),
      ),
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, base, 'payments'), orderBy('paidAtMs', 'desc'), limit(80)),
        (snap) => {
          setPayments(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Payment, 'id'>) })));
        },
        (err) => handleFirestoreError(err, OperationType.LIST, `${base}/payments`),
      ),
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, base, 'cashSessions'), orderBy('openedAtMs', 'desc'), limit(20)),
        (snap) => {
          setCashSessions(
            snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<CashSession, 'id'>) })),
          );
        },
        (err) => handleFirestoreError(err, OperationType.LIST, `${base}/cashSessions`),
      ),
    );

    return () => {
      unsubs.forEach((fn) => fn());
    };
  }, [authReady, uid, activeStationId, canReadAdminData]);

  const syncPendingDrafts = useCallback(async () => {
    if (!activeStationId || !user || syncingDrafts) return { synced: 0, failed: 0 };
    setSyncingDrafts(true);
    let synced = 0;
    let failed = 0;
    try {
      const drafts = await offlineDb.pendingDrafts
        .where('stationId')
        .equals(activeStationId)
        .toArray();
      for (const draft of drafts) {
        try {
          await offlineDb.pendingDrafts.update(draft.idempotencyKey, {
            syncStatus: 'SYNCING',
            attempts: draft.attempts + 1,
          });
          await createWashOrderAtomic({
            stationId: activeStationId,
            userId: user.uid,
            userName: draft.createdByName || actorDisplayName,
            customerId: draft.customerId,
            customerName: draft.customerName,
            customerPhone: draft.customerPhone,
            vehicleCategoryId: draft.vehicleCategoryId,
            vehicleCategoryName: draft.vehicleCategoryName,
            vehicleLabel: draft.vehicleLabel,
            registrationNumber: draft.registrationNumber,
            priority: draft.priority,
            priorityReason: draft.priorityReason,
            servicesSnapshot: draft.servicesSnapshot,
            subtotalXof: draft.subtotalXof,
            discountXof: draft.discountXof,
            totalXof: draft.totalXof,
            estimatedDurationMinutes: draft.estimatedDurationMinutes,
            notes: draft.notes,
            clientIdempotencyKey: draft.idempotencyKey,
          });
          await offlineDb.pendingDrafts.delete(draft.idempotencyKey);
          synced++;
        } catch (err) {
          failed++;
          await offlineDb.pendingDrafts.update(draft.idempotencyKey, {
            syncStatus: 'FAILED',
            lastError: err instanceof Error ? err.message : 'Erreur de synchronisation',
          });
        }
      }
      await refreshPendingDrafts();
    } finally {
      setSyncingDrafts(false);
    }
    return { synced, failed };
  }, [activeStationId, user, actorDisplayName, syncingDrafts, refreshPendingDrafts]);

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
