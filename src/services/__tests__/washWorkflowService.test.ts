import { describe, expect, it } from 'vitest';
import type { WashOrderStatus } from '../../types/domain';
import { ALLOWED_TRANSITIONS, canTransition } from '../washWorkflowService';

describe('machine à états du lavage (§9)', () => {
  it('autorise le parcours nominal complet', () => {
    expect(canTransition('QUEUED', 'ASSIGNED')).toBe(true);
    expect(canTransition('ASSIGNED', 'IN_PROGRESS')).toBe(true);
    expect(canTransition('IN_PROGRESS', 'QUALITY_CHECK')).toBe(true);
    expect(canTransition('QUALITY_CHECK', 'READY_FOR_PICKUP')).toBe(true);
    expect(canTransition('READY_FOR_PICKUP', 'DELIVERED')).toBe(true);
  });

  it('interdit de démarrer sans affectation (QUEUED → IN_PROGRESS)', () => {
    expect(canTransition('QUEUED', 'IN_PROGRESS')).toBe(false);
  });

  it('autorise la reprise après contrôle qualité et la libération vers la file', () => {
    expect(canTransition('QUALITY_CHECK', 'IN_PROGRESS')).toBe(true);
    expect(canTransition('ASSIGNED', 'QUEUED')).toBe(true);
  });

  it('rend DELIVERED et CANCELLED terminaux, sans aucune sortie', () => {
    const all = Object.keys(ALLOWED_TRANSITIONS) as WashOrderStatus[];
    for (const target of all) {
      expect(canTransition('DELIVERED', target)).toBe(false);
      expect(canTransition('CANCELLED', target)).toBe(false);
    }
  });

  it('refuse les sauts arbitraires (ex. livrer depuis la file)', () => {
    expect(canTransition('QUEUED', 'DELIVERED')).toBe(false);
    expect(canTransition('IN_PROGRESS', 'READY_FOR_PICKUP')).toBe(false);
    expect(canTransition('IN_PROGRESS', 'QUALITY_CHECK')).toBe(true);
  });
});
