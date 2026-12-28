/** Station, membres, invitations, facturation et messagerie. (Phase 8 : `domain.ts` éclaté, baril `index.ts`). */
import { type UserRole, type PlanId, type SubscriptionStatus, type BillingCycle } from './enums';

export interface UserProfile {
  uid: string;
  displayName: string;
  photoUrl?: string;
  activeStationId?: string;
  stationIds: string[];
}

export interface Station {
  id: string;
  name: string;
  address?: string;
  city?: string;
  commune?: string;
  phone?: string;
  currency: 'XOF';
  timezone?: string;
  openingHours?: string;
  receiptFooter?: string;
  /** URL du logo commercial (https://… ou chemin local) — §4.1. Vide = aucun logo. */
  logoUrl?: string;
  queueAlertMinutes: number;
  allocationMode: 'ASSISTED' | 'AUTO';
  nextQueueSequence: number;
  nextTicketSequence: number;
  nextReceiptSequence: number;
  nextInvoiceSequence?: number;
  ownerId: string;
  demoSeeded?: boolean;
  // SaaS Multi-tenant & Subscription fields
  planId?: PlanId;
  subscriptionStatus?: SubscriptionStatus;
  billingCycle?: BillingCycle;
  trialEndsAtMs?: number;
  currentPeriodEndMs?: number;
  maxBays?: number;
  maxEmployees?: number;
  maxMembers?: number;
  maxOrdersPerMonth?: number;
  monthlyOrderCount?: number;
  currentPeriodKey?: string;
  suspendedReason?: string;
  createdAtMs?: number;
}

export interface StationMember {
  id: string;
  userId: string;
  displayName: string;
  role: UserRole;
  status: 'ACTIVE' | 'INACTIVE';
  email?: string;
}

export interface StationInvitation {
  id: string;
  code: string;
  stationId: string;
  stationName: string;
  email: string;
  role: UserRole;
  status: 'PENDING' | 'ACCEPTED' | 'REVOKED';
  invitedBy: string;
  invitedByName: string;
  expiresAtMs: number;
  acceptedBy?: string;
  createdAtMs?: number;
}

export interface BillingRequest {
  id: string;
  stationId: string;
  stationName: string;
  requestedBy: string;
  requestedByName: string;
  requestedByEmail?: string;
  targetPlanId: PlanId;
  billingCycle: BillingCycle;
  amountXof: number;
  paymentChannel: 'WAVE' | 'ORANGE_MONEY' | 'MTN_MOMO' | 'CARD' | 'BANK_TRANSFER';
  paymentReference: string;
  contactPhone: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  adminNote?: string;
  reviewedBy?: string;
  reviewedAtMs?: number;
  createdAtMs: number;
}

export interface InvoiceRecord {
  id: string;
  invoiceNumber: string;
  stationId: string;
  stationName: string;
  planId: PlanId;
  billingCycle: BillingCycle;
  amountXof: number;
  paymentChannel: string;
  paymentReference: string;
  status: 'PAID' | 'VOID';
  issuedAtMs: number;
  periodStartMs: number;
  periodEndMs: number;
}

export interface AuditLogEntry {
  id: string;
  action: string;
  category: 'TEAM' | 'CATALOG' | 'STATION' | 'FINANCE' | 'BILLING' | 'SECURITY';
  summary: string;
  actorId: string;
  actorName: string;
  createdAtMs: number;
}

export interface ManagerPermissions {
  canCreateOrder: boolean;
  canManageQueue: boolean;
  canDispatch: boolean;
  canManageBays: boolean;
  canManageCustomers: boolean;
  canManageWashers: boolean;
  canHandleCash: boolean;
  canViewReports: boolean;
  canEditCatalog: boolean;
  canContactSupport: boolean;
}

export type ManagerPermissionKey = keyof ManagerPermissions;

export interface StationManager {
  id: string;
  displayName: string;
  phone?: string;
  jobTitle: string;
  pinSalt: string;
  pinHash: string;
  permissions: ManagerPermissions;
  isActive: boolean;
  lastLoginAtMs?: number;
  createdAtMs: number;
}

export interface ChatMessage {
  id: string;
  text: string;
  senderId: string;
  senderName: string;
  senderRole: 'OWNER' | 'MANAGER' | 'WEBMASTER';
  createdAtMs: number;
}

export interface SupportThread {
  id: string; // equals stationId
  stationId: string;
  stationName: string;
  ownerId: string;
  ownerName: string;
  status: 'OPEN' | 'RESOLVED';
  lastMessage: string;
  lastSenderRole: 'OWNER' | 'MANAGER' | 'WEBMASTER';
  lastMessageAtMs: number;
  unreadForAdmin: number;
  unreadForStation: number;
}
