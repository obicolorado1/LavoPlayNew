import type { BayStatus, EmployeeStatus, PaymentMethod, PaymentStatus, PriorityLevel, UserRole, WashOrderStatus } from '../types/domain';

export const ALLOWED_TRANSITIONS: Record<WashOrderStatus, WashOrderStatus[]> = {
  QUEUED: ['ASSIGNED', 'CANCELLED'],
  ASSIGNED: ['IN_PROGRESS', 'QUEUED', 'CANCELLED'],
  IN_PROGRESS: ['QUALITY_CHECK', 'CANCELLED'],
  QUALITY_CHECK: ['READY_FOR_PICKUP', 'IN_PROGRESS'],
  READY_FOR_PICKUP: ['DELIVERED', 'IN_PROGRESS'],
  DELIVERED: [],
  CANCELLED: [],
};

export function canTransition(from: WashOrderStatus, to: WashOrderStatus): boolean {
  return ALLOWED_TRANSITIONS[from]?.includes(to) ?? false;
}

export const ORDER_STATUS_META: Record<
  WashOrderStatus,
  { label: string; textClass: string; surfaceClass: string }
> = {
  QUEUED: {
    label: 'En attente',
    textClass: 'text-amber-600 dark:text-amber-400',
    surfaceClass: 'bg-amber-500/10',
  },
  ASSIGNED: {
    label: 'Affecté',
    textClass: 'text-sky-600 dark:text-sky-400',
    surfaceClass: 'bg-sky-500/10',
  },
  IN_PROGRESS: {
    label: 'En lavage',
    textClass: 'text-blue-600 dark:text-blue-400',
    surfaceClass: 'bg-blue-500/10',
  },
  QUALITY_CHECK: {
    label: 'Contrôle qualité',
    textClass: 'text-violet-600 dark:text-violet-400',
    surfaceClass: 'bg-violet-500/10',
  },
  READY_FOR_PICKUP: {
    label: 'Prêt',
    textClass: 'text-emerald-600 dark:text-emerald-400',
    surfaceClass: 'bg-emerald-500/10',
  },
  DELIVERED: {
    label: 'Livré',
    textClass: 'text-slate-600 dark:text-slate-400',
    surfaceClass: 'bg-slate-500/10',
  },
  CANCELLED: {
    label: 'Annulé',
    textClass: 'text-rose-600 dark:text-rose-400',
    surfaceClass: 'bg-rose-500/10',
  },
};

export const BAY_STATUS_META: Record<
  BayStatus,
  { label: string; textClass: string; ringClass: string }
> = {
  AVAILABLE: {
    label: 'Disponible',
    textClass: 'text-emerald-600 dark:text-emerald-400',
    ringClass: 'border-emerald-500/30',
  },
  RESERVED: {
    label: 'Réservée',
    textClass: 'text-sky-600 dark:text-sky-400',
    ringClass: 'border-sky-500/30',
  },
  OCCUPIED: {
    label: 'Occupée',
    textClass: 'text-blue-600 dark:text-blue-400',
    ringClass: 'border-blue-500/35',
  },
  CLEANING: {
    label: 'Nettoyage baie',
    textClass: 'text-amber-600 dark:text-amber-400',
    ringClass: 'border-amber-500/30',
  },
  MAINTENANCE: {
    label: 'Maintenance',
    textClass: 'text-rose-600 dark:text-rose-400',
    ringClass: 'border-rose-500/35',
  },
  OUT_OF_SERVICE: {
    label: 'Hors service',
    textClass: 'text-slate-500 dark:text-slate-400',
    ringClass: 'border-slate-500/30',
  },
};

export const EMPLOYEE_STATUS_META: Record<
  EmployeeStatus,
  { label: string; textClass: string }
> = {
  AVAILABLE: { label: 'Disponible', textClass: 'text-emerald-600 dark:text-emerald-400' },
  BUSY: { label: 'Occupé', textClass: 'text-blue-600 dark:text-blue-400' },
  BREAK: { label: 'En pause', textClass: 'text-amber-600 dark:text-amber-400' },
  ABSENT: { label: 'Absent', textClass: 'text-rose-600 dark:text-rose-400' },
  OFFLINE: { label: 'Hors service', textClass: 'text-slate-500 dark:text-slate-400' },
};

export const PRIORITY_META: Record<
  PriorityLevel,
  { label: string; weight: number; textClass: string }
> = {
  URGENT: { label: 'Urgente', weight: 3, textClass: 'text-rose-600 dark:text-rose-400' },
  PRIORITY: { label: 'Prioritaire', weight: 2, textClass: 'text-amber-600 dark:text-amber-400' },
  NORMAL: { label: 'Normale', weight: 1, textClass: 'text-slate-500 dark:text-slate-400' },
};

export const PAYMENT_STATUS_META: Record<
  PaymentStatus,
  { label: string; textClass: string }
> = {
  UNPAID: { label: 'Impayé', textClass: 'text-rose-600 dark:text-rose-400' },
  PARTIAL: { label: 'Partiel', textClass: 'text-amber-600 dark:text-amber-400' },
  PAID: { label: 'Payé', textClass: 'text-emerald-600 dark:text-emerald-400' },
};

export const PAYMENT_METHOD_LABEL: Record<PaymentMethod, string> = {
  CASH: 'Espèces',
  MOBILE_MONEY: 'Mobile Money',
  CARD: 'Carte bancaire',
};

export const ROLE_LABEL: Record<UserRole, string> = {
  OWNER: 'Propriétaire',
  MANAGER: 'Responsable',
  RECEPTIONIST: 'Réceptionniste',
  WASHER: 'Laveur',
};
