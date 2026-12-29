import { describe, expect, it } from 'vitest';
import { validateAssignmentCompatibility } from '../assignmentValidation';
import { makeBay, makeEmployee, makeOrder, makeSnapshot, makeVehicleCategory } from './fixtures';

const cats = [makeVehicleCategory()];

describe('validation transactionnelle d’affectation (A1 / Phase 5)', () => {
  it('accepte une baie compatible, un laveur compétent et une taille dans les bornes', () => {
    const result = validateAssignmentCompatibility({
      order: makeOrder(),
      bay: makeBay(),
      workers: [makeEmployee()],
      vehicleCategories: cats,
    });
    expect(result.ok).toBe(true);
    expect(result.errors).toEqual([]);
  });

  it('refuse une baie trop petite pour le véhicule (gabarit)', () => {
    const result = validateAssignmentCompatibility({
      order: makeOrder(),
      bay: makeBay({ vehicleSizeLimit: 'S' }),
      workers: [makeEmployee()],
      vehicleCategories: cats,
    });
    expect(result.ok).toBe(false);
    expect(result.errors.join(' ')).toMatch(/Gabarit/);
  });

  it('refuse une baie ne prenant pas en charge la prestation', () => {
    const result = validateAssignmentCompatibility({
      order: makeOrder(),
      bay: makeBay({ compatibleServiceCategoryIds: ['sc-autre'] }),
      workers: [makeEmployee()],
      vehicleCategories: cats,
    });
    expect(result.ok).toBe(false);
    expect(result.errors.join(' ')).toMatch(/Prestation non prise en charge/);
  });

  it('refuse une équipe incomplète pour les compétences requises', () => {
    const result = validateAssignmentCompatibility({
      order: makeOrder(),
      bay: makeBay(),
      workers: [makeEmployee({ skillServiceIds: ['srv-autre'] })],
      vehicleCategories: cats,
    });
    expect(result.ok).toBe(false);
    expect(result.errors.join(' ')).toMatch(/compétences requises/);
  });

  it('refuse une équipe sous le minimum requis par la prestation', () => {
    const order = makeOrder({
      servicesSnapshot: [makeSnapshot({ requiredTeamSizeMin: 2, requiredTeamSizeMax: 3 })],
    });
    const result = validateAssignmentCompatibility({
      order,
      bay: makeBay(),
      workers: [makeEmployee()],
      vehicleCategories: cats,
    });
    expect(result.ok).toBe(false);
    expect(result.errors.join(' ')).toMatch(/Équipe trop petite/);
  });

  it('refuse une équipe au-dessus du maximum autorisé', () => {
    const order = makeOrder({
      servicesSnapshot: [makeSnapshot({ requiredTeamSizeMin: 1, requiredTeamSizeMax: 1 })],
    });
    const result = validateAssignmentCompatibility({
      order,
      bay: makeBay(),
      workers: [makeEmployee(), makeEmployee({ id: 'emp-2', firstName: 'Mariam' })],
      vehicleCategories: cats,
    });
    expect(result.ok).toBe(false);
    expect(result.errors.join(' ')).toMatch(/Équipe trop grande/);
  });

  it('refuse une prestation incompatible avec la catégorie du véhicule (snapshot §4.4)', () => {
    const order = makeOrder({
      servicesSnapshot: [makeSnapshot({ compatibleVehicleCategoryIds: ['vc-berline'] })],
    });
    const result = validateAssignmentCompatibility({
      order,
      bay: makeBay(),
      workers: [makeEmployee()],
      vehicleCategories: cats,
    });
    expect(result.ok).toBe(false);
    expect(result.errors.join(' ')).toMatch(/incompatible avec la catégorie/);
  });

  it('classe les compétences manquantes comme dérogables (§8.5)', () => {
    const result = validateAssignmentCompatibility({
      order: makeOrder(),
      bay: makeBay(),
      workers: [makeEmployee({ skillServiceIds: ['srv-autre'] })],
      vehicleCategories: cats,
    });
    expect(result.ok).toBe(false);
    expect(result.overridableErrors.length).toBeGreaterThan(0);
    expect(result.errors.length).toBe(result.overridableErrors.length);
  });

  it('classe une baie incompatible comme dérogable', () => {
    const result = validateAssignmentCompatibility({
      order: makeOrder(),
      bay: makeBay({ vehicleSizeLimit: 'S' }),
      workers: [makeEmployee()],
      vehicleCategories: cats,
    });
    expect(result.overridableErrors.join(' ')).toMatch(/Gabarit/);
  });

  it('classe la taille d’équipe hors bornes comme bloquante (non dérogable)', () => {
    const order = makeOrder({
      servicesSnapshot: [makeSnapshot({ requiredTeamSizeMin: 2, requiredTeamSizeMax: 3 })],
    });
    const result = validateAssignmentCompatibility({
      order,
      bay: makeBay(),
      workers: [makeEmployee()],
      vehicleCategories: cats,
    });
    expect(result.ok).toBe(false);
    expect(result.overridableErrors).toHaveLength(0);
    expect(result.errors.join(' ')).toMatch(/Équipe trop petite/);
  });

  it('préserve la sémantique historique : listes de compatibilité vides = aucune restriction', () => {
    const result = validateAssignmentCompatibility({
      order: makeOrder(),
      bay: makeBay({ compatibleServiceCategoryIds: [], compatibleVehicleCategoryIds: [] }),
      workers: [makeEmployee()],
      vehicleCategories: cats,
    });
    expect(result.ok).toBe(true);
  });
});

describe('niveaux de maîtrise requis (§19)', () => {
  const orderLevel2 = () =>
    makeOrder({ servicesSnapshot: [{ ...makeSnapshot(), requiredSkillLevel: 2 }] });

  it('refuse un laveur confirmé quand un expérimenté est requis (erreur dérogable)', () => {
    const result = validateAssignmentCompatibility({
      order: orderLevel2(),
      bay: makeBay(),
      workers: [makeEmployee()],
      vehicleCategories: cats,
    });
    expect(result.ok).toBe(false);
    expect(result.errors.join(' ')).toMatch(/Niveau insuffisant/);
    expect(result.overridableErrors.join(' ')).toMatch(/Niveau insuffisant/);
  });

  it('accepte un laveur expérimenté sur la prestation', () => {
    const result = validateAssignmentCompatibility({
      order: orderLevel2(),
      bay: makeBay(),
      workers: [makeEmployee({ skillLevels: { 'srv-ext': 2 } })],
      vehicleCategories: cats,
    });
    expect(result.ok).toBe(true);
    expect(result.errors).toEqual([]);
  });
});
