import {
  SIZE_RANK,
  type Bay,
  type Employee,
  type VehicleCategory,
  type WashOrder,
} from '../types/domain';
import { getDayKey, getEmployeeCompletedToday } from '../lib/format';
import { sortQueuedOrders } from './queueService';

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
  return { requiredServiceIds, requiredCategoryIds, minTeamSize, maxTeamSize };
}

/**
 * Deterministic ResourceAllocationService:
 * 1. Filters strictly compatible bays (active, AVAILABLE, vehicle size, service categories).
 * 2. Filters available workers with capacity and at least one matching skill (or fallback if none configured).
 * 3. Builds valid team combinations of size [minTeamSize, maxTeamSize] covering ALL required skills.
 * 4. Scores deterministically without ever violating hard constraints.
 */
export function analyzeOrderAllocation(
  order: WashOrder,
  bays: Bay[],
  employees: Employee[],
  vehicleCategories: VehicleCategory[],
): OrderAllocationAnalysis {
  const { requiredServiceIds, requiredCategoryIds, minTeamSize, maxTeamSize } =
    getOrderRequirements(order);

  const compatibleBays = bays.filter(
    (b) => isBayCompatibleWithOrder(b, order, vehicleCategories).ok,
  );

  const todayKey = getDayKey();
  const availableWorkers = employees
    .filter(isWorkerAvailable)
    .sort((a, b) => {
      if (a.currentAssignmentCount !== b.currentAssignmentCount) {
        return a.currentAssignmentCount - b.currentAssignmentCount;
      }
      return (
        getEmployeeCompletedToday(a, todayKey) - getEmployeeCompletedToday(b, todayKey)
      );
    });

  const eligibleWorkers = availableWorkers.filter(
    (w) =>
      requiredServiceIds.length === 0 ||
      w.skillServiceIds.some((sid) => requiredServiceIds.includes(sid)),
  );

  if (compatibleBays.length === 0) {
    return {
      orderId: order.id,
      compatibleBays: [],
      eligibleWorkers,
      requiredServiceIds,
      requiredCategoryIds,
      minTeamSize,
      maxTeamSize,
      suggestions: [],
      blockingReason: 'Aucune baie compatible actuellement disponible.',
    };
  }

  if (availableWorkers.length < minTeamSize) {
    return {
      orderId: order.id,
      compatibleBays,
      eligibleWorkers,
      requiredServiceIds,
      requiredCategoryIds,
      minTeamSize,
      maxTeamSize,
      suggestions: [],
      blockingReason: `Équipe insuffisante (${availableWorkers.length}/${minTeamSize} laveur disponible).`,
    };
  }

  // Generate bounded candidate teams covering all required service skills
  const teamPool = eligibleWorkers.slice(0, 8);
  const candidateTeams: Employee[][] = [];

  const targetMax = Math.min(maxTeamSize, Math.max(minTeamSize, 2), teamPool.length);

  function buildCombos(startIdx: number, current: Employee[]) {
    if (candidateTeams.length >= 12) return;
    if (current.length >= minTeamSize && current.length <= targetMax) {
      if (workerCoversSkills(current, requiredServiceIds)) {
        candidateTeams.push([...current]);
      }
    }
    if (current.length >= targetMax) return;
    for (let i = startIdx; i < teamPool.length; i++) {
      current.push(teamPool[i]);
      buildCombos(i + 1, current);
      current.pop();
    }
  }

  buildCombos(0, []);

  // Also check 3-worker combo if 1–2 workers couldn't cover all required skills
  if (candidateTeams.length === 0 && maxTeamSize >= 3 && teamPool.length >= 3) {
    for (let i = 0; i < teamPool.length - 2 && candidateTeams.length < 6; i++) {
      for (let j = i + 1; j < teamPool.length - 1 && candidateTeams.length < 6; j++) {
        for (let k = j + 1; k < teamPool.length && candidateTeams.length < 6; k++) {
          const team = [teamPool[i], teamPool[j], teamPool[k]];
          if (workerCoversSkills(team, requiredServiceIds)) {
            candidateTeams.push(team);
          }
        }
      }
    }
  }

  if (candidateTeams.length === 0) {
    return {
      orderId: order.id,
      compatibleBays,
      eligibleWorkers,
      requiredServiceIds,
      requiredCategoryIds,
      minTeamSize,
      maxTeamSize,
      suggestions: [],
      blockingReason: 'Aucun laveur disponible ne couvre toutes les compétences requises.',
    };
  }

  const vehCat = vehicleCategories.find((c) => c.id === order.vehicleCategoryId);
  const vehRank = vehCat ? SIZE_RANK[vehCat.sizeClass] : 3;

  const suggestions: AllocationSuggestion[] = [];
  for (const bay of compatibleBays) {
    const bayRank = SIZE_RANK[bay.vehicleSizeLimit] ?? 3;
    // Prefer tightest compatible bay so XL bays stay free for Pick-ups/4x4
    const sizeFitBonus = Math.max(0, 20 - (bayRank - vehRank) * 5);
    const specificityBonus = bay.compatibleServiceCategoryIds.length > 0 ? 10 : 0;

    for (const workers of candidateTeams) {
      const loadPenalty = workers.reduce(
        (sum, w) =>
          sum + w.currentAssignmentCount * 15 + getEmployeeCompletedToday(w, todayKey) * 2,
        0,
      );
      const teamBonus = workers.length === minTeamSize ? 12 : 6;
      const priorityBonus =
        order.priority === 'URGENT' ? 20 : order.priority === 'PRIORITY' ? 10 : 0;

      const score = 50 + sizeFitBonus + specificityBonus + teamBonus + priorityBonus - loadPenalty;

      // Speed gain estimate when multiple workers share the job
      const speedFactor = workers.length > 1 ? 0.85 : 1;
      const estimatedDurationMinutes = Math.max(
        10,
        Math.round(order.estimatedDurationMinutes * speedFactor),
      );

      const reasons: string[] = [
        `${bay.name} compatible ${order.vehicleCategoryName}`,
        workers.length === 1
          ? `${workers[0].firstName} couvre toutes les compétences`
          : `Équipe de ${workers.length} laveurs complémentaire`,
      ];
      if (bayRank === vehRank) {
        reasons.push('Gabarit optimal (préserve les grandes baies)');
      }
      if (workers.every((w) => w.currentAssignmentCount === 0)) {
        reasons.push('Équipe immédiatement libre');
      }

      suggestions.push({
        key: `${bay.id}__${workers.map((w) => w.id).sort().join('_')}`,
        bay,
        workers,
        score,
        estimatedDurationMinutes,
        reasons,
      });
    }
  }

  suggestions.sort((a, b) => b.score - a.score || a.key.localeCompare(b.key));

  return {
    orderId: order.id,
    compatibleBays,
    eligibleWorkers,
    requiredServiceIds,
    requiredCategoryIds,
    minTeamSize,
    maxTeamSize,
    suggestions: suggestions.slice(0, 6),
  };
}

/**
 * Computes a conflict-free batch plan for Automatic Allocation mode.
 */
export function computeAutoAllocationPlan(
  orders: WashOrder[],
  bays: Bay[],
  employees: Employee[],
  vehicleCategories: VehicleCategory[],
): { order: WashOrder; suggestion: AllocationSuggestion }[] {
  const sorted = sortQueuedOrders(orders);
  const usedBayIds = new Set<string>();
  const workerLoad = new Map<string, number>();
  const plan: { order: WashOrder; suggestion: AllocationSuggestion }[] = [];

  for (const order of sorted) {
    const virtualBays = bays.map((b) =>
      usedBayIds.has(b.id) ? { ...b, status: 'RESERVED' as const } : b,
    );
    const virtualWorkers = employees.map((e) => ({
      ...e,
      currentAssignmentCount: e.currentAssignmentCount + (workerLoad.get(e.id) ?? 0),
    }));

    const analysis = analyzeOrderAllocation(order, virtualBays, virtualWorkers, vehicleCategories);
    const best = analysis.suggestions[0];
    if (best) {
      usedBayIds.add(best.bay.id);
      for (const w of best.workers) {
        workerLoad.set(w.id, (workerLoad.get(w.id) ?? 0) + 1);
      }
      plan.push({ order, suggestion: best });
    }
  }

  return plan;
}
