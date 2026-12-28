import { collection, doc, limit, onSnapshot, orderBy, query } from 'firebase/firestore';
import type { Dispatch, RefObject, SetStateAction } from 'react';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { saveCache } from '../lib/offlineDb';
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

/** Paramètres partagés des abonnements temps réel de la station (Phase 8). */
export interface StationSubscriptionParams {
  activeStationId: string;
  base: string;
  cachePrefix: string;
  canReadAdminData: boolean;
  syncManagerRef: RefObject<(rows: StationManager[]) => void>;
  setStation: Dispatch<SetStateAction<Station | null>>;
  setLoading: Dispatch<SetStateAction<boolean>>;
  setMembers: Dispatch<SetStateAction<StationMember[]>>;
  setManagers: Dispatch<SetStateAction<StationManager[]>>;
  setInternalMessages: Dispatch<SetStateAction<ChatMessage[]>>;
  setSupportThread: Dispatch<SetStateAction<SupportThread | null>>;
  setSupportMessages: Dispatch<SetStateAction<ChatMessage[]>>;
  setInvoices: Dispatch<SetStateAction<InvoiceRecord[]>>;
  setAuditLogs: Dispatch<SetStateAction<AuditLogEntry[]>>;
  setVehicleCategories: Dispatch<SetStateAction<VehicleCategory[]>>;
  setServiceCategories: Dispatch<SetStateAction<ServiceCategory[]>>;
  setServices: Dispatch<SetStateAction<ServiceItem[]>>;
  setPackages: Dispatch<SetStateAction<ServicePackage[]>>;
  setBays: Dispatch<SetStateAction<Bay[]>>;
  setEmployees: Dispatch<SetStateAction<Employee[]>>;
  setCustomers: Dispatch<SetStateAction<Customer[]>>;
  setWashOrders: Dispatch<SetStateAction<WashOrder[]>>;
  setPayments: Dispatch<SetStateAction<Payment[]>>;
  setCashSessions: Dispatch<SetStateAction<CashSession[]>>;
}

/**
 * Abonnements cœur : document station, membres, et — pour les rôles
 * autorisés — factures, audit, gérants PIN et messageries.
 * Extrait tel quel du provider (Phase 8) ; retourne les désabonnements.
 */
export function subscribeStationCore(p: StationSubscriptionParams): (() => void)[] {
  const {
    activeStationId,
    base,
    cachePrefix,
    canReadAdminData,
    syncManagerRef,
    setStation,
    setLoading,
    setMembers,
    setInvoices,
    setAuditLogs,
    setManagers,
    setInternalMessages,
    setSupportThread,
    setSupportMessages,
  } = p;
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

  return unsubs;
}
