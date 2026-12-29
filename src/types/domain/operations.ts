/** Commandes de lavage, affectations, paiements et sessions de caisse. (Phase 8 : `domain.ts` éclaté, baril `index.ts`). */
import { type PriorityLevel, type WashOrderStatus, type PaymentStatus, type PaymentMethod, type AllocationMode } from './enums';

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
  /**
   * Copie des équipements requis de la prestation au moment de la commande
   * (§19) : le validateur d'affectation revérifie l'équipement de la baie
   * sur l'historique figé. Absent sur les anciennes commandes.
   */
  requiredEquipmentIds?: string[];
  /** Niveau minimal requis figé au moment de la commande (§19). */
  requiredSkillLevel?: number;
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
