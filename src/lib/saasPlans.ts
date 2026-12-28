import type { BillingCycle, PlanId, Station, SubscriptionStatus } from '../types/domain';

export interface SaaSPlanConfig {
  id: PlanId;
  name: string;
  tagline: string;
  monthlyPriceXof: number;
  yearlyMonthlyPriceXof: number;
  yearlyTotalXof: number;
  maxStations: number;
  maxBays: number;
  maxEmployees: number;
  maxMembers: number;
  maxOrdersPerMonth: number;
  highlighted?: boolean;
  features: string[];
}

export const SAAS_PLANS: Record<PlanId, SaaSPlanConfig> = {
  FREE_TRIAL: {
    id: 'FREE_TRIAL',
    name: 'Essai gratuit',
    tagline: '14 jours complets pour démarrer sans engagement.',
    monthlyPriceXof: 0,
    yearlyMonthlyPriceXof: 0,
    yearlyTotalXof: 0,
    maxStations: 1,
    maxBays: 6,
    maxEmployees: 8,
    maxMembers: 3,
    maxOrdersPerMonth: 250,
    features: [
      '1 station active',
      'Jusqu’à 6 baies et 8 laveurs',
      '3 comptes collaborateurs',
      '250 tickets de lavage / mois',
      'PWA mobile-first & mode hors ligne',
    ],
  },
  STARTER: {
    id: 'STARTER',
    name: 'Starter',
    tagline: 'Idéal pour une station de quartier indépendante.',
    monthlyPriceXof: 15000,
    yearlyMonthlyPriceXof: 12000,
    yearlyTotalXof: 144000,
    maxStations: 1,
    maxBays: 6,
    maxEmployees: 10,
    maxMembers: 4,
    maxOrdersPerMonth: 800,
    features: [
      '1 station active',
      'Jusqu’à 6 baies et 10 laveurs',
      '4 comptes collaborateurs (RBAC)',
      '800 tickets / mois',
      'Caisse FCFA, reçus & exports CSV',
    ],
  },
  PRO: {
    id: 'PRO',
    name: 'Pro',
    tagline: 'Pour les stations à fort trafic et petits réseaux.',
    monthlyPriceXof: 35000,
    yearlyMonthlyPriceXof: 28000,
    yearlyTotalXof: 336000,
    maxStations: 3,
    maxBays: 15,
    maxEmployees: 25,
    maxMembers: 12,
    maxOrdersPerMonth: 5000,
    highlighted: true,
    features: [
      'Jusqu’à 3 stations multi-sites',
      '15 baies & 25 laveurs par station',
      '12 comptes collaborateurs (RBAC)',
      '5 000 tickets / mois par station',
      'Journal d’audit & dispatch avancé',
    ],
  },
  ENTERPRISE: {
    id: 'ENTERPRISE',
    name: 'Entreprise',
    tagline: 'Réseaux multi-communes, flottes et stations premium.',
    monthlyPriceXof: 75000,
    yearlyMonthlyPriceXof: 60000,
    yearlyTotalXof: 720000,
    maxStations: 10,
    maxBays: 30,
    maxEmployees: 40,
    maxMembers: 30,
    maxOrdersPerMonth: 25000,
    features: [
      'Jusqu’à 10 stations centralisées',
      '30 baies & 40 laveurs par station',
      '30 comptes collaborateurs',
      '25 000 tickets / mois par station',
      'Accompagnement dédié & SLA prioritaire',
    ],
  },
};

export const PLAN_ORDER: PlanId[] = ['STARTER', 'PRO', 'ENTERPRISE'];

export const SUBSCRIPTION_STATUS_META: Record<
  SubscriptionStatus,
  { label: string; colorClass: string }
> = {
  TRIALING: { label: 'Période d’essai', colorClass: 'text-sky-600 dark:text-sky-400' },
  ACTIVE: { label: 'Actif', colorClass: 'text-emerald-600 dark:text-emerald-400' },
  PAST_DUE: { label: 'Paiement attendu', colorClass: 'text-amber-600 dark:text-amber-400' },
  SUSPENDED: { label: 'Suspendu', colorClass: 'text-rose-600 dark:text-rose-400' },
};

export const PLATFORM_ADMIN_EMAIL = 'obicolorado1@gmail.com';

export function getPeriodKey(ms = Date.now()): string {
  const d = new Date(ms);
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
}

export function getPlanPriceXof(planId: PlanId, cycle: BillingCycle): number {
  const plan = SAAS_PLANS[planId];
  return cycle === 'YEARLY' ? plan.yearlyTotalXof : plan.monthlyPriceXof;
}

export function getEffectiveLimits(station: Station | null) {
  const planId: PlanId = station?.planId ?? 'FREE_TRIAL';
  const base = SAAS_PLANS[planId] ?? SAAS_PLANS.FREE_TRIAL;
  return {
    planId,
    planName: base.name,
    maxStations: base.maxStations,
    maxBays: station?.maxBays ?? base.maxBays,
    maxEmployees: station?.maxEmployees ?? base.maxEmployees,
    maxMembers: station?.maxMembers ?? base.maxMembers,
    maxOrdersPerMonth: station?.maxOrdersPerMonth ?? base.maxOrdersPerMonth,
  };
}

export function getTrialDaysLeft(station: Station | null, nowMs = Date.now()): number {
  if (!station || station.subscriptionStatus !== 'TRIALING' || !station.trialEndsAtMs) return 0;
  return Math.max(0, Math.ceil((station.trialEndsAtMs - nowMs) / (1000 * 60 * 60 * 24)));
}

export type StationLockReason =
  | 'SUSPENDED'
  | 'TRIAL_EXPIRED'
  | 'SUBSCRIPTION_EXPIRED'
  | null;

export function getStationLockReason(
  station: Station | null,
  nowMs = Date.now(),
): StationLockReason {
  if (!station) return null;
  if (station.subscriptionStatus === 'SUSPENDED') return 'SUSPENDED';
  if (
    station.subscriptionStatus === 'TRIALING' &&
    typeof station.trialEndsAtMs === 'number' &&
    station.trialEndsAtMs > 0 &&
    nowMs > station.trialEndsAtMs
  ) {
    return 'TRIAL_EXPIRED';
  }
  if (
    (station.subscriptionStatus === 'ACTIVE' || station.subscriptionStatus === 'PAST_DUE') &&
    typeof station.currentPeriodEndMs === 'number' &&
    station.currentPeriodEndMs > 0 &&
    nowMs > station.currentPeriodEndMs
  ) {
    return 'SUBSCRIPTION_EXPIRED';
  }
  return null;
}

export function isStationSuspended(station: Station | null, nowMs = Date.now()): boolean {
  return getStationLockReason(station, nowMs) !== null;
}

export function getStationLockMessage(
  station: Station | null,
  nowMs = Date.now(),
): string {
  const reason = getStationLockReason(station, nowMs);
  if (reason === 'TRIAL_EXPIRED') {
    return 'Votre période d’essai gratuit est expirée. Choisissez un forfait pour reprendre l’exploitation.';
  }
  if (reason === 'SUBSCRIPTION_EXPIRED') {
    return 'Votre abonnement est arrivé à échéance. Renouvelez votre forfait pour reprendre les écritures.';
  }
  if (reason === 'SUSPENDED') {
    return station?.suspendedReason || 'Régularisez votre abonnement pour reprendre l’écriture.';
  }
  return '';
}

export interface StationCreationAllowance {
  allowed: boolean;
  ownedCount: number;
  maxAllowed: number;
  bestPlanName: string;
  reason: string;
}

export function getStationCreationAllowance(
  ownedStations: Station[],
  nowMs = Date.now(),
): StationCreationAllowance {
  if (ownedStations.length === 0) {
    return {
      allowed: true,
      ownedCount: 0,
      maxAllowed: SAAS_PLANS.FREE_TRIAL.maxStations,
      bestPlanName: SAAS_PLANS.FREE_TRIAL.name,
      reason: '',
    };
  }

  const activeOwned = ownedStations.filter((st) => !isStationSuspended(st, nowMs));
  if (activeOwned.length === 0) {
    return {
      allowed: false,
      ownedCount: ownedStations.length,
      maxAllowed: 0,
      bestPlanName: getEffectiveLimits(ownedStations[0]).planName,
      reason:
        'Votre abonnement existant est expiré ou suspendu. Régularisez votre station actuelle avant d’en créer une nouvelle.',
    };
  }

  let bestLimits = getEffectiveLimits(activeOwned[0]);
  for (const st of activeOwned.slice(1)) {
    const lim = getEffectiveLimits(st);
    if (lim.maxStations > bestLimits.maxStations) {
      bestLimits = lim;
    }
  }

  if (ownedStations.length >= bestLimits.maxStations) {
    return {
      allowed: false,
      ownedCount: ownedStations.length,
      maxAllowed: bestLimits.maxStations,
      bestPlanName: bestLimits.planName,
      reason: `Limite multi-stations atteinte (${ownedStations.length}/${bestLimits.maxStations}) pour votre forfait ${bestLimits.planName}. Passez au forfait Pro (3 stations) ou Entreprise (10 stations).`,
    };
  }

  return {
    allowed: true,
    ownedCount: ownedStations.length,
    maxAllowed: bestLimits.maxStations,
    bestPlanName: bestLimits.planName,
    reason: '',
  };
}

export function getMonthlyOrderCount(station: Station | null, nowMs = Date.now()): number {
  if (!station) return 0;
  const key = getPeriodKey(nowMs);
  return station.currentPeriodKey === key ? station.monthlyOrderCount ?? 0 : 0;
}
