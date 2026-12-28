import type { Vehicle } from '../types/domain';

/**
 * Libellé d'affichage d'un véhicule enregistré (A6) :
 * « couleur marque modèle », repli sur l'immatriculation,
 * puis « Véhicule » si rien n'est renseigné.
 */
export function vehicleDisplayLabel(
  v: Pick<Vehicle, 'brand' | 'model' | 'color' | 'registrationNumber'>,
): string {
  const parts = [v.color, v.brand, v.model].filter((x): x is string => Boolean(x));
  if (parts.length > 0) return parts.join(' ');
  return v.registrationNumber || 'Véhicule';
}
