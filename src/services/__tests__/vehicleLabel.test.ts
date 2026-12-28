import { describe, expect, it } from 'vitest';
import { vehicleDisplayLabel } from '../../lib/vehicleLabel';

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
