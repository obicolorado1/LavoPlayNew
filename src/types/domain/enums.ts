/** Énumérations et constantes transverses du domaine. (Phase 8 : `domain.ts` éclaté, baril `index.ts`). */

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

export const SIZE_RANK: Record<VehicleSizeClass, number> = {
  XS: 1,
  S: 2,
  M: 3,
  L: 4,
  XL: 5,
};
