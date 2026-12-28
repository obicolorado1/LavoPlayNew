import { createContext, useContext } from 'react';
import type { PendingWashDraft } from '../lib/offlineDb';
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

/**
 * Contrat du contexte de données station (Phase 8) : forme des données
 * temps réel exposée aux vues et hook d'accès. Le provider vit dans
 * StationDataContext.tsx.
 */
export interface StationDataContextValue {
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

export const StationDataContext = createContext<StationDataContextValue | null>(null);

export function useStationData() {
  const ctx = useContext(StationDataContext);
  if (!ctx) throw new Error('useStationData must be used inside StationDataProvider');
  return ctx;
}
