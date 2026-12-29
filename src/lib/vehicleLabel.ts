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

/**
 * Un véhicule du client porte-t-il déjà cette immatriculation
 * (comparaison normalisée) ? Sert à éviter les doublons lors de la
 * création automatique à la réception (A6 finitions).
 */
export function hasVehicleWithPlate(
  vehicles: Pick<Vehicle, 'registrationNumber'>[],
  plate: string,
): boolean {
  const normalized = plate.trim().toUpperCase();
  if (!normalized) return false;
  return vehicles.some((v) => (v.registrationNumber || '').toUpperCase() === normalized);
}
