/**
 * Plans SaaS et règles de verrouillage de station.
 * Les données (forfaits, métadonnées d'abonnement) vivent dans
 * `saasPlanData.ts` (Phase 8) ; ce module garde les helpers purs
 * et ré-exporte les données pour compatibilité des imports.
 */
import type { BillingCycle, PlanId, Station } from '../types/domain';
import { SAAS_PLANS } from './saasPlanData';

export {
  PLATFORM_ADMIN_EMAIL,
  PLAN_ORDER,
  SAAS_PLANS,
  SUBSCRIPTION_STATUS_META,
  type SaaSPlanConfig,
} from './saasPlanData';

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
      bestPlanName: getEffectiveLimits(ownedStations[0] ?? null).planName,
      reason:
        'Votre abonnement existant est expiré ou suspendu. Régularisez votre station actuelle avant d’en créer une nouvelle.',
    };
  }

  let bestLimits = getEffectiveLimits(activeOwned[0] ?? null);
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
