import { describe, expect, it } from 'vitest';
import { EQUIPMENT_CATALOG, equipmentLabel } from './equipments';

describe('catalogue d’équipements (§19)', () => {
  it('contient exactement les 8 identifiants stockés, sans doublon', () => {
    // Ces identifiants sont persistés (baies, prestations, snapshots) :
    // les renommer casserait les données existantes — la liste est figée ici.
    expect(EQUIPMENT_CATALOG.map((e) => e.id)).toEqual([
      'high_pressure',
      'foam_cannon',
      'vacuum',
      'steam',
      'extractor',
      'polisher',
      'air_blow',
      'lift',
    ]);
    expect(new Set(EQUIPMENT_CATALOG.map((e) => e.id)).size).toBe(EQUIPMENT_CATALOG.length);
  });

  it('chaque équipement a un libellé non vide', () => {
    for (const item of EQUIPMENT_CATALOG) {
      expect(item.label.trim().length).toBeGreaterThan(0);
    }
  });

  it('equipmentLabel résout les identifiants connus et retombe sur l’identifiant', () => {
    expect(equipmentLabel('steam')).toBe('Vapeur sèche');
    expect(equipmentLabel('high_pressure')).toBe('Haute pression');
    expect(equipmentLabel('inconnu_xyz')).toBe('inconnu_xyz');
  });
});
