import { equipmentLabel } from '../../lib/equipments';
import { SIZE_RANK, type Bay, type Employee, type VehicleCategory, type WashOrder } from '../../types/domain';

export interface AllocationSuggestion {
  key: string;
  bay: Bay;
  workers: Employee[];
  score: number;
  estimatedDurationMinutes: number;
  reasons: string[];
}

export interface OrderAllocationAnalysis {
  orderId: string;
  compatibleBays: Bay[];
  eligibleWorkers: Employee[];
  requiredServiceIds: string[];
  requiredCategoryIds: string[];
  requiredEquipmentIds: string[];
  minTeamSize: number;
  maxTeamSize: number;
  suggestions: AllocationSuggestion[];
  blockingReason?: string;
}

export function isBayCompatibleWithOrder(
  bay: Bay,
  order: WashOrder,
  vehicleCategories: VehicleCategory[],
): { ok: boolean; reason?: string } {
  if (!bay.isActive) return { ok: false, reason: 'Baie désactivée' };
  if (bay.status !== 'AVAILABLE') return { ok: false, reason: `Baie non disponible (${bay.status})` };

  const cat = vehicleCategories.find((c) => c.id === order.vehicleCategoryId);
  if (cat) {
    const maxRank = SIZE_RANK[bay.vehicleSizeLimit] ?? 3;
    const vehRank = SIZE_RANK[cat.sizeClass] ?? 3;
    if (vehRank > maxRank) {
      return { ok: false, reason: `Gabarit ${cat.sizeClass} supérieur à la limite ${bay.vehicleSizeLimit}` };
    }
  }

  if (
    bay.compatibleVehicleCategoryIds.length > 0 &&
    !bay.compatibleVehicleCategoryIds.includes(order.vehicleCategoryId)
  ) {
    return { ok: false, reason: `Catégorie ${order.vehicleCategoryName} non acceptée` };
  }

  const requiredCatIds = [...new Set(order.servicesSnapshot.map((s) => s.categoryId))];
  if (bay.compatibleServiceCategoryIds.length > 0) {
    const missingCat = requiredCatIds.find(
      (cid) => !bay.compatibleServiceCategoryIds.includes(cid),
    );
    if (missingCat) {
      return { ok: false, reason: 'Prestation non prise en charge par cette baie' };
    }
  }

  const requiredEquipmentIds = getOrderRequirements(order).requiredEquipmentIds;
  const bayEquipmentIds = bay.equipmentIds ?? [];
  const missingEquipment = requiredEquipmentIds.filter((eid) => !bayEquipmentIds.includes(eid));
  if (missingEquipment.length > 0) {
    return {
      ok: false,
      reason: `Équipement requis manquant : ${missingEquipment.map(equipmentLabel).join(', ')}`,
    };
  }

  return { ok: true };
}

export function isWorkerAvailable(worker: Employee): boolean {
  if (!worker.isActive) return false;
  if (worker.status === 'BREAK' || worker.status === 'ABSENT' || worker.status === 'OFFLINE') {
    return false;
  }
  return worker.currentAssignmentCount < worker.maxConcurrentAssignments;
}

export function workerCoversSkills(workers: Employee[], requiredServiceIds: string[]): boolean {
  if (requiredServiceIds.length === 0) return workers.length > 0;
  const covered = new Set<string>();
  for (const w of workers) {
    for (const sid of w.skillServiceIds) {
      covered.add(sid);
    }
  }
  return requiredServiceIds.every((sid) => covered.has(sid));
}

/**
 * Exigences déduites du snapshot de commande (services, catégories,
 * tailles d'équipe min/max). Partagé par l'analyse de suggestions et par
 * la validation transactionnelle (`assignmentValidation.ts`) afin que
 * l'UI et la couche données appliquent exactement les mêmes règles.
 */
export function getOrderRequirements(order: WashOrder) {
  const requiredServiceIds = [...new Set(order.servicesSnapshot.map((s) => s.serviceId))];
  const requiredCategoryIds = [...new Set(order.servicesSnapshot.map((s) => s.categoryId))];
  const minTeamSize = Math.max(
    1,
    ...order.servicesSnapshot.map((s) => s.requiredTeamSizeMin || 1),
  );
  const maxTeamSize = Math.max(
    minTeamSize,
    Math.min(5, ...order.servicesSnapshot.map((s) => s.requiredTeamSizeMax || 2)),
  );
  const requiredEquipmentIds = [
    ...new Set(order.servicesSnapshot.flatMap((s) => s.requiredEquipmentIds ?? [])),
  ];
  return { requiredServiceIds, requiredCategoryIds, requiredEquipmentIds, minTeamSize, maxTeamSize };
}
