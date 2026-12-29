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

export function isWorkerAvailable(worker: Employee, nowMs: number = Date.now()): boolean {
  if (!worker.isActive) return false;
  if (worker.status === 'BREAK' || worker.status === 'ABSENT' || worker.status === 'OFFLINE') {
    return false;
  }
  if (worker.currentAssignmentCount >= worker.maxConcurrentAssignments) return false;
  return isWorkerOnShift(worker, nowMs);
}

/**
 * Le laveur est-il en poste à l'instant donné (§19, quarts de travail) ?
 * Sans horaire déclaré : toujours en poste. Fenêtre [startHour, endHour)
 * en heure locale du poste de l'opérateur ; endHour ≤ startHour = quart
 * de nuit traversant minuit.
 */
export function isWorkerOnShift(worker: Employee, nowMs: number = Date.now()): boolean {
  const schedule = worker.schedule;
  if (!schedule) return true;
  const date = new Date(nowMs);
  if (
    schedule.workDays &&
    schedule.workDays.length > 0 &&
    !schedule.workDays.includes(date.getDay())
  ) {
    return false;
  }
  const startHour = schedule.startHour ?? 0;
  const endHour = schedule.endHour ?? 24;
  const hour = date.getHours();
  if (endHour > startHour) return hour >= startHour && hour < endHour;
  return hour >= startHour || hour < endHour;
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

/** Niveau effectif d'un laveur sur une prestation (§19) : 0 = non maîtrisée, sinon 1..3. */
export function getWorkerSkillLevel(worker: Employee, serviceId: string): number {
  const declared = worker.skillLevels?.[serviceId];
  if (typeof declared === 'number' && declared >= 1) return Math.min(3, Math.round(declared));
  return worker.skillServiceIds.includes(serviceId) ? 1 : 0;
}

/** L'équipe couvre-t-elle chaque prestation au niveau requis (§19) ? */
export function workerMeetsSkillLevels(
  workers: Employee[],
  requirements: { serviceId: string; minLevel: number }[],
): boolean {
  return requirements.every((r) =>
    workers.some((w) => getWorkerSkillLevel(w, r.serviceId) >= r.minLevel),
  );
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
  const skillRequirements = order.servicesSnapshot.map((s) => ({
    serviceId: s.serviceId,
    minLevel: s.requiredSkillLevel ?? 1,
  }));
  return {
    requiredServiceIds,
    requiredCategoryIds,
    requiredEquipmentIds,
    skillRequirements,
    minTeamSize,
    maxTeamSize,
  };
}
