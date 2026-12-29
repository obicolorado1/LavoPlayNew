import { describe, expect, it } from 'vitest';
import { hasVehicleWithPlate, vehicleDisplayLabel } from '../../lib/vehicleLabel';

describe('vehicleDisplayLabel', () => {
  it('assemble couleur, marque et modèle dans l\'ordre', () => {
    expect(vehicleDisplayLabel({ color: 'Gris', brand: 'Toyota', model: 'RAV4' })).toBe(
      'Gris Toyota RAV4',
    );
  });

  it('ignore les champs absents', () => {
    expect(vehicleDisplayLabel({ brand: 'Nissan', model: 'Juke' })).toBe('Nissan Juke');
    expect(vehicleDisplayLabel({ model: 'Corolla' })).toBe('Corolla');
  });

  it('retombe sur l\'immatriculation puis sur « Véhicule »', () => {
    expect(vehicleDisplayLabel({ registrationNumber: 'AA-452-CI' })).toBe('AA-452-CI');
    expect(vehicleDisplayLabel({})).toBe('Véhicule');
  });
});

describe('hasVehicleWithPlate', () => {
  const fleet = [{ registrationNumber: 'AA-452-CI' }, { registrationNumber: 'BB-001' }, {}];

  it('détecte un doublon malgré casse et espaces', () => {
    expect(hasVehicleWithPlate(fleet, ' aa-452-ci ')).toBe(true);
  });

  it('retourne false si plaque absente de la liste ou vide', () => {
    expect(hasVehicleWithPlate(fleet, 'ZZ-999')).toBe(false);
    expect(hasVehicleWithPlate(fleet, '')).toBe(false);
    expect(hasVehicleWithPlate([], 'AA-452-CI')).toBe(false);
  });
});
