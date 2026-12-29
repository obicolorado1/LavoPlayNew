import { describe, expect, it } from 'vitest';
import {
  analyzeOrderAllocation,
  isWorkerOnShift,
  computeAutoAllocationPlan,
  isWorkerAvailable,
  workerCoversSkills,
} from '../resourceAllocationService';
import { makeBay, makeEmployee, makeOrder, makeSnapshot, makeVehicleCategory } from './fixtures';

const cats = [makeVehicleCategory()];

describe('moteur d’affectation — analyse (§8.1 à §8.4)', () => {
  it('propose une baie compatible et un laveur compétent disponible', () => {
    const analysis = analyzeOrderAllocation(makeOrder(), [makeBay()], [makeEmployee()], cats);
    expect(analysis.blockingReason).toBeUndefined();
    expect(analysis.suggestions.length).toBeGreaterThan(0);
    expect(analysis.suggestions[0]!.bay.id).toBe('bay-1');
    expect(workerCoversSkills(analysis.suggestions[0]!.workers, analysis.requiredServiceIds)).toBe(true);
  });

  it('écarte une baie trop petite pour le gabarit du véhicule', () => {
    const smallBay = makeBay({ vehicleSizeLimit: 'M' });
    const analysis = analyzeOrderAllocation(makeOrder(), [smallBay], [makeEmployee()], cats);
    expect(analysis.compatibleBays).toHaveLength(0);
    expect(analysis.blockingReason).toMatch(/Aucune baie compatible/);
  });

  it('écarte une baie qui ne prend pas en charge la catégorie de prestation', () => {
    const bay = makeBay({ compatibleServiceCategoryIds: ['sc-autre'] });
    const analysis = analyzeOrderAllocation(makeOrder(), [bay], [makeEmployee()], cats);
    expect(analysis.suggestions).toHaveLength(0);
    expect(analysis.blockingReason).toMatch(/Aucune baie compatible/);
  });

  it('écarte une baie réservée ou en maintenance', () => {
    for (const status of ['RESERVED', 'MAINTENANCE', 'OUT_OF_SERVICE'] as const) {
      const analysis = analyzeOrderAllocation(
        makeOrder(),
        [makeBay({ status })],
        [makeEmployee()],
        cats,
      );
      expect(analysis.compatibleBays).toHaveLength(0);
    }
  });

  it('refuse un laveur en pause/absent ou à capacité atteinte', () => {
    expect(isWorkerAvailable(makeEmployee({ status: 'BREAK' }))).toBe(false);
    expect(isWorkerAvailable(makeEmployee({ status: 'ABSENT' }))).toBe(false);
    expect(isWorkerAvailable(makeEmployee({ currentAssignmentCount: 1 }))).toBe(false);

    const analysis = analyzeOrderAllocation(
      makeOrder(),
      [makeBay()],
      [makeEmployee({ status: 'BREAK' })],
      cats,
    );
    expect(analysis.suggestions).toHaveLength(0);
    expect(analysis.blockingReason).toMatch(/Équipe insuffisante/);
  });

  it('refuse une équipe qui ne couvre pas toutes les compétences requises', () => {
    const worker = makeEmployee({ skillServiceIds: ['srv-autre'] });
    const analysis = analyzeOrderAllocation(makeOrder(), [makeBay()], [worker], cats);
    expect(analysis.suggestions).toHaveLength(0);
    expect(analysis.blockingReason).toMatch(/compétences requises/);
  });

  it('compose une équipe complémentaire couvrant plusieurs prestations', () => {
    const order = makeOrder({
      servicesSnapshot: [
        makeSnapshot(),
        makeSnapshot({
          serviceId: 'srv-int',
          categoryId: 'sc-int',
          serviceName: 'Nettoyage intérieur',
          categoryName: 'Intérieur',
        }),
      ],
    });
    const bay = makeBay({ compatibleServiceCategoryIds: ['sc-ext', 'sc-int'] });
    const extWorker = makeEmployee({ id: 'w-ext', skillServiceIds: ['srv-ext'] });
    const intWorker = makeEmployee({
      id: 'w-int',
      firstName: 'Ibrahim',
      skillServiceIds: ['srv-int'],
    });
    const analysis = analyzeOrderAllocation(order, [bay], [extWorker, intWorker], cats);
    const team = analysis.suggestions.find((s) => s.workers.length === 2);
    expect(team).toBeDefined();
    expect(team?.workers.map((w) => w.id).sort()).toEqual(['w-ext', 'w-int']);
  });

  it('est déterministe : mêmes entrées, mêmes suggestions dans le même ordre', () => {
    const input = () => analyzeOrderAllocation(makeOrder(), [makeBay()], [makeEmployee()], cats);
    expect(input().suggestions.map((s) => s.key)).toEqual(
      input().suggestions.map((s) => s.key),
    );
  });
});

describe('plan d’affectation automatique (§8.7)', () => {
  it('ne réutilise jamais la même baie dans un plan', () => {
    const orders = [
      makeOrder({ id: 'o1', queueSequence: 1 }),
      makeOrder({ id: 'o2', queueSequence: 2 }),
    ];
    const workers = [
      makeEmployee({ id: 'w1' }),
      makeEmployee({ id: 'w2', firstName: 'Mariam' }),
    ];
    const plan = computeAutoAllocationPlan(orders, [makeBay()], workers, cats);
    expect(plan).toHaveLength(1);
    expect(new Set(plan.map((p) => p.suggestion.bay.id)).size).toBe(plan.length);
  });
});

describe('équipements de baie (§19)', () => {
  const orderWithHp = () =>
    makeOrder({ servicesSnapshot: [{ ...makeSnapshot(), requiredEquipmentIds: ['high_pressure'] }] });

  it('écarte une baie sans l’équipement requis et explique le blocage', () => {
    const analysis = analyzeOrderAllocation(orderWithHp(), [makeBay()], [makeEmployee()], cats);
    expect(analysis.suggestions).toHaveLength(0);
    expect(analysis.requiredEquipmentIds).toEqual(['high_pressure']);
    expect(analysis.blockingReason).toContain('équipement requis');
    expect(analysis.blockingReason).toContain('Haute pression');
  });

  it('propose la baie équipée avec la raison correspondante', () => {
    const bay = makeBay({ equipmentIds: ['high_pressure'] });
    const analysis = analyzeOrderAllocation(orderWithHp(), [bay], [makeEmployee()], cats);
    expect(analysis.suggestions.length).toBeGreaterThan(0);
    expect(analysis.suggestions[0]!.reasons.join(' ')).toContain('Équipement requis réuni');
  });
});

describe('niveaux de maîtrise (§19)', () => {
  const orderLevel2 = () =>
    makeOrder({ servicesSnapshot: [{ ...makeSnapshot(), requiredSkillLevel: 2 }] });

  it('écarte un laveur confirmé quand un expérimenté est requis', () => {
    const analysis = analyzeOrderAllocation(orderLevel2(), [makeBay()], [makeEmployee()], cats);
    expect(analysis.suggestions).toHaveLength(0);
    expect(analysis.blockingReason).toContain('niveau requis');
  });

  it('propose le laveur expérimenté', () => {
    const worker = makeEmployee({ skillLevels: { 'srv-ext': 2 } });
    const analysis = analyzeOrderAllocation(orderLevel2(), [makeBay()], [worker], cats);
    expect(analysis.suggestions.length).toBeGreaterThan(0);
  });

  it('préfère l’expert au confirmé à niveau requis égal (bonus de surqualification)', () => {
    const confirmed = makeEmployee();
    const expert = makeEmployee({ id: 'emp-expert', skillLevels: { 'srv-ext': 3 } });
    const analysis = analyzeOrderAllocation(makeOrder(), [makeBay()], [confirmed, expert], cats);
    expect(analysis.suggestions[0]!.workers[0]!.id).toBe('emp-expert');
  });
});

describe('quarts de travail (§19)', () => {
  const mon10 = new Date(2024, 0, 8, 10).getTime(); // lundi 8 jan. 2024, 10 h
  const sun10 = new Date(2024, 0, 7, 10).getTime(); // dimanche 7 jan. 2024, 10 h

  it('sans horaire déclaré : toujours en poste', () => {
    expect(isWorkerOnShift(makeEmployee(), mon10)).toBe(true);
    expect(isWorkerOnShift(makeEmployee(), sun10)).toBe(true);
  });

  it('respecte les jours travaillés', () => {
    const w = makeEmployee({ schedule: { workDays: [1, 2, 3, 4, 5] } });
    expect(isWorkerOnShift(w, mon10)).toBe(true);
    expect(isWorkerOnShift(w, sun10)).toBe(false);
  });

  it('respecte la fenêtre horaire [début, fin)', () => {
    const w = makeEmployee({ schedule: { startHour: 8, endHour: 17 } });
    expect(isWorkerOnShift(w, new Date(2024, 0, 8, 7).getTime())).toBe(false);
    expect(isWorkerOnShift(w, new Date(2024, 0, 8, 8).getTime())).toBe(true);
    expect(isWorkerOnShift(w, new Date(2024, 0, 8, 17).getTime())).toBe(false);
  });

  it('gère les quarts de nuit (fin ≤ début)', () => {
    const w = makeEmployee({ schedule: { startHour: 22, endHour: 6 } });
    expect(isWorkerOnShift(w, new Date(2024, 0, 8, 23).getTime())).toBe(true);
    expect(isWorkerOnShift(w, new Date(2024, 0, 9, 3).getTime())).toBe(true);
    expect(isWorkerOnShift(w, new Date(2024, 0, 8, 12).getTime())).toBe(false);
  });

  it('l’analyse écarte les laveurs hors quart', () => {
    const today = new Date().getDay();
    const offShift = makeEmployee({ schedule: { workDays: [(today + 1) % 7] } });
    const analysis = analyzeOrderAllocation(makeOrder(), [makeBay()], [offShift], cats);
    expect(analysis.suggestions).toHaveLength(0);
  });
});
