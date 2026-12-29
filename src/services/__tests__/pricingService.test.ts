import { describe, expect, it } from 'vitest';
import {
  buildOrderSnapshots,
  computePackageDiscount,
  isPackageCompatibleWithVehicleCategory,
  isServiceCompatibleWithVehicleCategory,
  resolveServicePrice,
} from '../pricingService';
import { makePackage, makeService, makeServiceCategory } from './fixtures';

describe('tarification par catégorie (§4.4/§4.6)', () => {
  it('applique le tarif spécifique de la catégorie de véhicule', () => {
    expect(resolveServicePrice(makeService(), 'vc-suv')).toBe(2500);
  });

  it('retombe sur le prix de base pour une catégorie sans tarif spécifique', () => {
    expect(resolveServicePrice(makeService(), 'vc-berline')).toBe(2000);
    const sansTarifs = makeService();
    delete sansTarifs.pricesByCategory;
    expect(resolveServicePrice(sansTarifs, 'vc-suv')).toBe(2000);
  });

  it('ignore un tarif négatif (repli sur le prix de base)', () => {
    const srv = makeService({ pricesByCategory: { 'vc-suv': -100 } });
    expect(resolveServicePrice(srv, 'vc-suv')).toBe(2000);
  });
});

describe('compatibilité prestation ↔ véhicule (§4.4)', () => {
  it('liste vide ou absente = compatible avec toutes les catégories', () => {
    expect(isServiceCompatibleWithVehicleCategory([], 'vc-suv')).toBe(true);
    expect(isServiceCompatibleWithVehicleCategory(undefined, 'vc-suv')).toBe(true);
  });

  it('liste restrictive = compatible uniquement avec les catégories listées', () => {
    expect(isServiceCompatibleWithVehicleCategory(['vc-suv'], 'vc-suv')).toBe(true);
    expect(isServiceCompatibleWithVehicleCategory(['vc-suv'], 'vc-berline')).toBe(false);
  });

  it('un forfait est incompatible dès qu’une de ses prestations l’est', () => {
    const services = [
      makeService({ id: 'srv-ext', compatibleVehicleCategoryIds: [] }),
      makeService({ id: 'srv-int', compatibleVehicleCategoryIds: ['vc-berline'] }),
    ];
    const pkg = makePackage({ serviceIds: ['srv-ext', 'srv-int'] });
    expect(isPackageCompatibleWithVehicleCategory(pkg, services, 'vc-suv')).toBe(false);
    expect(isPackageCompatibleWithVehicleCategory(pkg, services, 'vc-berline')).toBe(true);
  });
});

describe('construction des snapshots de commande (§4.6)', () => {
  const categories = [makeServiceCategory()];

  it('fige prix par catégorie, options, durée et compatibilités', () => {
    const srv = makeService({ compatibleVehicleCategoryIds: ['vc-suv', 'vc-berline'] });
    const snaps = buildOrderSnapshots({
      selectedServices: [srv],
      serviceCategories: categories,
      vehicleCategoryId: 'vc-suv',
      selectedOptionKeys: ['srv-ext:opt-1'],
    });
    expect(snaps).toHaveLength(1);
    expect(snaps[0]!.unitPriceXof).toBe(2500);
    expect(snaps[0]!.subtotalXof).toBe(3500);
    expect(snaps[0]!.durationMinutes).toBe(30);
    expect(snaps[0]!.categoryName).toBe('Extérieur');
    expect(snaps[0]!.compatibleVehicleCategoryIds).toEqual(['vc-suv', 'vc-berline']);
    expect(snaps[0]!.compatibleVehicleCategoryIds).not.toBe(srv.compatibleVehicleCategoryIds);
  });

  it('exclut les prestations incompatibles avec la catégorie choisie', () => {
    const srv = makeService({ compatibleVehicleCategoryIds: ['vc-berline'] });
    const snaps = buildOrderSnapshots({
      selectedServices: [srv],
      serviceCategories: categories,
      vehicleCategoryId: 'vc-suv',
      selectedOptionKeys: [],
    });
    expect(snaps).toHaveLength(0);
  });

  it('conserve les anciens prix : modifier le catalogue ne change pas les snapshots', () => {
    const srv = makeService();
    const snaps = buildOrderSnapshots({
      selectedServices: [srv],
      serviceCategories: categories,
      vehicleCategoryId: 'vc-suv',
      selectedOptionKeys: [],
    });
    srv.basePriceXof = 9999;
    srv.pricesByCategory = { 'vc-suv': 8888 };
    expect(snaps[0]!.unitPriceXof).toBe(2500);
    expect(snaps[0]!.subtotalXof).toBe(2500);
  });
});

describe('remise forfaitaire (§4.5)', () => {
  it('remise = somme des prix unitaires inclus − prix du forfait (hors options)', () => {
    const categories = [makeServiceCategory()];
    const snaps = buildOrderSnapshots({
      selectedServices: [
        makeService({ id: 'srv-ext' }),
        makeService({ id: 'srv-int', name: 'Intérieur', basePriceXof: 3000, pricesByCategory: { 'vc-suv': 3000 }, options: [] }),
      ],
      serviceCategories: categories,
      vehicleCategoryId: 'vc-suv',
      selectedOptionKeys: ['srv-ext:opt-1'],
    });
    // Unitaires 2500 + 3000 = 5500 ; forfait 4000 → remise 1500 (l'option cire n'entre pas).
    expect(computePackageDiscount(snaps, makePackage({ priceXof: 4000 }))).toBe(1500);
  });

  it('jamais de remise négative si le forfait coûte plus cher que ses prestations', () => {
    const categories = [makeServiceCategory()];
    const snaps = buildOrderSnapshots({
      selectedServices: [makeService()],
      serviceCategories: categories,
      vehicleCategoryId: 'vc-suv',
      selectedOptionKeys: [],
    });
    expect(computePackageDiscount(snaps, makePackage({ priceXof: 9000 }))).toBe(0);
  });
});

describe('équipements requis dans le snapshot (§19)', () => {
  it('fige une copie indépendante des équipements requis de la prestation', () => {
    const srv = makeService({ requiredEquipmentIds: ['vacuum'] });
    const snaps = buildOrderSnapshots({
      selectedServices: [srv],
      serviceCategories: [makeServiceCategory()],
      vehicleCategoryId: 'vc-suv',
      selectedOptionKeys: [],
    });
    expect(snaps[0]!.requiredEquipmentIds).toEqual(['vacuum']);
    expect(snaps[0]!.requiredEquipmentIds).not.toBe(srv.requiredEquipmentIds);
  });
});

describe('niveau requis dans le snapshot (§19)', () => {
  it('fige le niveau requis de la prestation (défaut 1)', () => {
    const snaps = buildOrderSnapshots({
      selectedServices: [makeService({ requiredSkillLevel: 2 })],
      serviceCategories: [makeServiceCategory()],
      vehicleCategoryId: 'vc-suv',
      selectedOptionKeys: [],
    });
    expect(snaps[0]!.requiredSkillLevel).toBe(2);

    const snapsDefault = buildOrderSnapshots({
      selectedServices: [makeService()],
      serviceCategories: [makeServiceCategory()],
      vehicleCategoryId: 'vc-suv',
      selectedOptionKeys: [],
    });
    expect(snapsDefault[0]!.requiredSkillLevel).toBe(1);
  });
});
