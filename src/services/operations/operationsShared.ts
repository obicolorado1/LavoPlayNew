import { doc, type Transaction } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { type AllocationMode, type VehicleCategory } from '../../types/domain';

/**
 * Lit (dans la transaction en cours) la catégorie du véhicule de la
 * commande, pour revérifier la compatibilité de la baie côté données
 * (anomalie A1 / Phase 5). Tableau vide si la catégorie est absente :
 * le validateur ignore alors le contrôle de gabarit, comme l'analyse.
 */
export async function readOrderVehicleCategories(
  tx: Transaction,
  stationId: string,
  vehicleCategoryId: string | undefined,
): Promise<VehicleCategory[]> {
  if (!vehicleCategoryId) return [];
  const snap = await tx.get(
    doc(db, 'stations', stationId, 'vehicleCategories', vehicleCategoryId),
  );
  return snap.exists()
    ? [{ id: snap.id, ...(snap.data() as Omit<VehicleCategory, 'id'>) }]
    : [];
}

export interface AssignResourcesInput {
  stationId: string;
  orderId: string;
  bayId: string;
  workerIds: string[];
  allocationMode: AllocationMode;
  reason?: string | undefined;
  /** Dérogation §8.5 : motif obligatoire (≥ 8 car.) pour forcer une incompatibilité dérogable. */
  overrideReason?: string | undefined;
  userId: string;
  userName: string;
}
