export type UserRole = 'OWNER' | 'MANAGER' | 'RECEPTIONIST' | 'WASHER';

export type PlanId = 'FREE_TRIAL' | 'STARTER' | 'PRO' | 'ENTERPRISE';

export type SubscriptionStatus = 'TRIALING' | 'ACTIVE' | 'PAST_DUE' | 'SUSPENDED';

export type BillingCycle = 'MONTHLY' | 'YEARLY';

export type VehicleSizeClass = 'XS' | 'S' | 'M' | 'L' | 'XL';

export type BayStatus =
  | 'AVAILABLE'
  | 'RESERVED'
  | 'OCCUPIED'
  | 'CLEANING'
  | 'MAINTENANCE'
  | 'OUT_OF_SERVICE';

export type EmployeeStatus = 'AVAILABLE' | 'BUSY' | 'BREAK' | 'ABSENT' | 'OFFLINE';

export type PriorityLevel = 'NORMAL' | 'PRIORITY' | 'URGENT';

export type WashOrderStatus =
  | 'QUEUED'
  | 'ASSIGNED'
  | 'IN_PROGRESS'
  | 'QUALITY_CHECK'
  | 'READY_FOR_PICKUP'
  | 'DELIVERED'
  | 'CANCELLED';

export type PaymentStatus = 'UNPAID' | 'PARTIAL' | 'PAID';

export type PaymentMethod = 'CASH' | 'MOBILE_MONEY' | 'CARD';

export type AllocationMode = 'ASSISTED' | 'AUTO' | 'MANUAL';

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

export interface VehicleCategory {
  id: string;
  name: string;
  description?: string;
  sizeClass: VehicleSizeClass;
  sortOrder: number;
  isActive: boolean;
}

export interface ServiceCategory {
  id: string;
  name: string;
  description?: string;
  color: string;
  sortOrder: number;
  isActive: boolean;
}

export interface ServiceOption {
  id: string;
  name: string;
  additionalPriceXof: number;
  additionalDurationMinutes: number;
}

export interface ServiceItem {
  id: string;
  categoryId: string;
  name: string;
  description?: string;
  estimatedDurationMinutes: number;
  requiredTeamSizeMin: number;
  requiredTeamSizeMax: number;
  basePriceXof: number;
  pricesByCategory?: Record<string, number>;
  compatibleVehicleCategoryIds?: string[];
  options?: ServiceOption[];
  isActive: boolean;
}

export interface ServicePackage {
  id: string;
  name: string;
  description?: string;
  priceXof: number;
  serviceIds: string[];
  isActive: boolean;
}

export interface Bay {
  id: string;
  name: string;
  code: string;
  description?: string;
  vehicleSizeLimit: VehicleSizeClass;
  status: BayStatus;
  isActive: boolean;
  compatibleServiceCategoryIds: string[];
  compatibleVehicleCategoryIds: string[];
  equipmentLabel?: string;
  currentWashOrderId?: string;
  currentTicketNumber?: string;
  currentVehicleLabel?: string;
  currentRegistration?: string;
  currentWorkerNames?: string[];
  assignedAtMs?: number;
  startedAtMs?: number;
  estimatedDurationMinutes?: number;
}

export interface Employee {
  id: string;
  firstName: string;
  lastName: string;
  phone?: string;
  /** URL photo du laveur (§6.1) : http(s) ou chemin local ; vide = initiales. */
  photoUrl?: string;
  status: EmployeeStatus;
  skillServiceIds: string[];
  maxConcurrentAssignments: number;
  currentAssignmentCount: number;
  completedTodayCount?: number;
  lastCompletedDayKey?: string;
  isActive: boolean;
}

export interface Customer {
  id: string;
  firstName: string;
  lastName?: string;
  phone?: string;
  email?: string;
  notes?: string;
  visitCount: number;
}

export interface Vehicle {
  id: string;
  customerId?: string;
  vehicleCategoryId: string;
  registrationNumber?: string;
  brand?: string;
  model?: string;
  color?: string;
  notes?: string;
}

export interface OrderServiceSnapshot {
  serviceId: string;
  categoryId: string;
  serviceName: string;
  categoryName: string;
  unitPriceXof: number;
  durationMinutes: number;
  requiredTeamSizeMin: number;
  requiredTeamSizeMax: number;
  /**
   * Copie des catégories de véhicules compatibles de la prestation au
   * moment de la commande (snapshot §4.4/§4.6) : permet au validateur
   * d'affectation de revérifier la compatibilité sur l'historique de la
   * commande, sans relire le catalogue. Absent sur les anciennes commandes.
   */
  compatibleVehicleCategoryIds?: string[];
  options: { name: string; additionalPriceXof: number; additionalDurationMinutes: number }[];
  subtotalXof: number;
}

export interface WashOrder {
  id: string;
  ticketNumber: string;
  status: WashOrderStatus;
  paymentStatus: PaymentStatus;
  queueSequence: number;
  priority: PriorityLevel;
  priorityReason?: string;
  customerId?: string;
  customerName?: string;
  customerPhone?: string;
  vehicleId?: string;
  vehicleCategoryId: string;
  vehicleCategoryName: string;
  vehicleLabel: string;
  registrationNumber?: string;
  servicesSnapshot: OrderServiceSnapshot[];
  subtotalXof: number;
  discountXof: number;
  totalXof: number;
  amountPaidXof: number;
  estimatedDurationMinutes: number;
  actualDurationMinutes?: number;
  activeAssignmentId?: string;
  activeBayId?: string;
  activeBayName?: string;
  activeWorkerIds?: string[];
  activeWorkerNames?: string[];
  qualityNote?: string;
  arrivalAtMs: number;
  assignedAtMs?: number;
  startedAtMs?: number;
  qualityCheckAtMs?: number;
  completedAtMs?: number;
  deliveredAtMs?: number;
  notes?: string;
  clientIdempotencyKey?: string;
  createdBy: string;
}

export interface WashOrderEvent {
  id: string;
  eventType: string;
  previousStatus?: string;
  newStatus?: string;
  description: string;
  performedBy: string;
  performedByName: string;
  createdAtMs: number;
}

export interface Assignment {
  id: string;
  washOrderId: string;
  ticketNumber: string;
  bayId: string;
  bayName: string;
  workerIds: string[];
  workerNames: string[];
  /** Motif de dérogation (§8.5), présent seulement si une incompatibilité a été forcée. */
  overrideReason?: string;
  allocationMode: AllocationMode;
  status: 'ACTIVE' | 'COMPLETED' | 'RELEASED' | 'REASSIGNED';
  reason?: string;
  assignedBy: string;
  assignedAtMs: number;
  startedAtMs?: number;
  releasedAtMs?: number;
}

export interface Payment {
  id: string;
  washOrderId: string;
  ticketNumber: string;
  receiptNumber: string;
  paymentMethod: PaymentMethod;
  amountXof: number;
  status: 'PAID';
  reference?: string;
  cashSessionId?: string;
  receivedBy: string;
  receivedByName: string;
  paidAtMs: number;
}

export interface CashSession {
  id: string;
  status: 'OPEN' | 'CLOSED';
  openingAmountXof: number;
  closingAmountXof?: number;
  totalCollectedXof: number;
  collectedCashXof?: number;
  collectedMobileMoneyXof?: number;
  collectedCardXof?: number;
  expectedCashXof?: number;
  varianceXof?: number;
  paymentCount: number;
  openedBy: string;
  openedByName: string;
  openedAtMs: number;
  closedByName?: string;
  closedAtMs?: number;
  notes?: string;
}

export const SIZE_RANK: Record<VehicleSizeClass, number> = {
  XS: 1,
  S: 2,
  M: 3,
  L: 4,
  XL: 5,
};
