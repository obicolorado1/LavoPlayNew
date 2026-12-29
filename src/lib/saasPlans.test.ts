import { describe, expect, it } from 'vitest';
import type { Station } from '../types/domain';
import {
  getEffectiveLimits,
  getMonthlyOrderCount,
  getPeriodKey,
  getPlanPriceXof,
  getStationCreationAllowance,
  getStationLockMessage,
  getStationLockReason,
  getTrialDaysLeft,
  isStationSuspended,
} from './saasPlans';

const station = (overrides: Record<string, unknown>) => overrides as unknown as Station;
const DAY = 1000 * 60 * 60 * 24;
const NOW = Date.UTC(2026, 11, 28, 12, 0, 0);

describe('saasPlans — prix, période, limites', () => {
  it('getPeriodKey rend l’année-mois UTC de la période', () => {
    expect(getPeriodKey(Date.UTC(2026, 0, 5))).toBe('2026-01');
    expect(getPeriodKey(Date.UTC(2026, 11, 31))).toBe('2026-12');
  });

  it('getPlanPriceXof selon le cycle', () => {
    expect(getPlanPriceXof('FREE_TRIAL', 'MONTHLY')).toBe(0);
    expect(getPlanPriceXof('STARTER', 'MONTHLY')).toBe(15000);
    expect(getPlanPriceXof('STARTER', 'YEARLY')).toBe(144000);
    expect(getPlanPriceXof('PRO', 'MONTHLY')).toBe(35000);
    expect(getPlanPriceXof('ENTERPRISE', 'YEARLY')).toBe(720000);
  });

  it('getEffectiveLimits : défauts FREE_TRIAL, overrides station prioritaires', () => {
    const def = getEffectiveLimits(null);
    expect(def.planId).toBe('FREE_TRIAL');
    expect(def.maxStations).toBe(1);
    expect(def.maxBays).toBe(6);
    expect(def.maxOrdersPerMonth).toBe(250);

    const pro = getEffectiveLimits(station({ planId: 'PRO', maxBays: 99, maxMembers: 2 }));
    expect(pro.planName).toBe('Pro');
    expect(pro.maxStations).toBe(3);
    expect(pro.maxBays).toBe(99);
    expect(pro.maxMembers).toBe(2);
    expect(pro.maxEmployees).toBe(25);
  });

  it('getMonthlyOrderCount ne compte que la période courante', () => {
    expect(getMonthlyOrderCount(null, NOW)).toBe(0);
    expect(
      getMonthlyOrderCount(
        station({ currentPeriodKey: getPeriodKey(NOW), monthlyOrderCount: 42 }),
        NOW,
      ),
    ).toBe(42);
    expect(
      getMonthlyOrderCount(station({ currentPeriodKey: '2026-11', monthlyOrderCount: 42 }), NOW),
    ).toBe(0);
    expect(getMonthlyOrderCount(station({ currentPeriodKey: getPeriodKey(NOW) }), NOW)).toBe(0);
  });
});

describe('saasPlans — essai et verrouillage', () => {
  it('getTrialDaysLeft arrondit au jour supérieur et borne à 0', () => {
    expect(getTrialDaysLeft(null, NOW)).toBe(0);
    expect(getTrialDaysLeft(station({ subscriptionStatus: 'ACTIVE' }), NOW)).toBe(0);
    expect(
      getTrialDaysLeft(
        station({ subscriptionStatus: 'TRIALING', trialEndsAtMs: NOW + 10 * DAY }),
        NOW,
      ),
    ).toBe(10);
    expect(
      getTrialDaysLeft(
        station({ subscriptionStatus: 'TRIALING', trialEndsAtMs: NOW + 9.2 * DAY }),
        NOW,
      ),
    ).toBe(10);
    expect(
      getTrialDaysLeft(
        station({ subscriptionStatus: 'TRIALING', trialEndsAtMs: NOW - DAY }),
        NOW,
      ),
    ).toBe(0);
  });

  it('getStationLockReason : matrice des statuts et échéances strictes', () => {
    expect(getStationLockReason(null, NOW)).toBeNull();
    expect(getStationLockReason(station({ subscriptionStatus: 'SUSPENDED' }), NOW)).toBe('SUSPENDED');
    expect(
      getStationLockReason(
        station({ subscriptionStatus: 'TRIALING', trialEndsAtMs: NOW - 1 }),
        NOW,
      ),
    ).toBe('TRIAL_EXPIRED');
    expect(
      getStationLockReason(
        station({ subscriptionStatus: 'TRIALING', trialEndsAtMs: NOW }),
        NOW,
      ),
    ).toBeNull();
    expect(getStationLockReason(station({ subscriptionStatus: 'TRIALING' }), NOW)).toBeNull();
    expect(
      getStationLockReason(
        station({ subscriptionStatus: 'ACTIVE', currentPeriodEndMs: NOW - 1 }),
        NOW,
      ),
    ).toBe('SUBSCRIPTION_EXPIRED');
    expect(
      getStationLockReason(
        station({ subscriptionStatus: 'PAST_DUE', currentPeriodEndMs: NOW - 1 }),
        NOW,
      ),
    ).toBe('SUBSCRIPTION_EXPIRED');
    expect(
      getStationLockReason(
        station({ subscriptionStatus: 'ACTIVE', currentPeriodEndMs: NOW + DAY }),
        NOW,
      ),
    ).toBeNull();
  });

  it('isStationSuspended et messages suivent la raison de verrouillage', () => {
    expect(isStationSuspended(station({ subscriptionStatus: 'ACTIVE', currentPeriodEndMs: NOW + DAY }), NOW)).toBe(false);
    expect(isStationSuspended(station({ subscriptionStatus: 'SUSPENDED' }), NOW)).toBe(true);
    expect(getStationLockMessage(station({ subscriptionStatus: 'ACTIVE', currentPeriodEndMs: NOW + DAY }), NOW)).toBe('');
    expect(
      getStationLockMessage(station({ subscriptionStatus: 'TRIALING', trialEndsAtMs: NOW - 1 }), NOW),
    ).toContain('essai');
    expect(
      getStationLockMessage(station({ subscriptionStatus: 'ACTIVE', currentPeriodEndMs: NOW - 1 }), NOW),
    ).toContain('échéance');
    expect(
      getStationLockMessage(
        station({ subscriptionStatus: 'SUSPENDED', suspendedReason: 'Impayé novembre' }),
        NOW,
      ),
    ).toBe('Impayé novembre');
    expect(getStationLockMessage(station({ subscriptionStatus: 'SUSPENDED' }), NOW)).toContain('Régularisez');
  });
});

describe('saasPlans — création de station', () => {
  it('aucune station : création autorisée dans la limite FREE_TRIAL', () => {
    const a = getStationCreationAllowance([], NOW);
    expect(a.allowed).toBe(true);
    expect(a.maxAllowed).toBe(1);
    expect(a.ownedCount).toBe(0);
  });

  it('toutes les stations existantes verrouillées : création refusée', () => {
    const a = getStationCreationAllowance([station({ subscriptionStatus: 'SUSPENDED' })], NOW);
    expect(a.allowed).toBe(false);
    expect(a.maxAllowed).toBe(0);
    expect(a.reason).toContain('expiré ou suspendu');
  });

  it('limite multi-stations du meilleur forfait actif', () => {
    const pro = () => station({ planId: 'PRO', subscriptionStatus: 'ACTIVE', currentPeriodEndMs: NOW + DAY });
    const starter = () => station({ planId: 'STARTER', subscriptionStatus: 'ACTIVE', currentPeriodEndMs: NOW + DAY });

    const under = getStationCreationAllowance([pro()], NOW);
    expect(under.allowed).toBe(true);
    expect(under.bestPlanName).toBe('Pro');
    expect(under.maxAllowed).toBe(3);

    const mixed = getStationCreationAllowance([starter(), pro()], NOW);
    expect(mixed.allowed).toBe(true);
    expect(mixed.bestPlanName).toBe('Pro');

    const full = getStationCreationAllowance([pro(), pro(), pro()], NOW);
    expect(full.allowed).toBe(false);
    expect(full.maxAllowed).toBe(3);
    expect(full.reason).toContain('3/3');

    const trial = getStationCreationAllowance([
      station({ planId: 'FREE_TRIAL', subscriptionStatus: 'TRIALING', trialEndsAtMs: NOW + DAY }),
    ], NOW);
    expect(trial.allowed).toBe(false);
    expect(trial.reason).toContain('1/1');
  });
});
