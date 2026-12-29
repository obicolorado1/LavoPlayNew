import { SIZE_RANK, type Bay, type Employee, type VehicleCategory, type WashOrder } from '../../types/domain';
import { equipmentLabel } from '../../lib/equipments';
import { getDayKey, getEmployeeCompletedToday } from '../../lib/format';
import { type AllocationSuggestion, type OrderAllocationAnalysis, isBayCompatibleWithOrder, isWorkerAvailable, getOrderRequirements, getWorkerSkillLevel, workerMeetsSkillLevels } from './compatibility';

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
  const { requiredServiceIds, requiredCategoryIds, requiredEquipmentIds, skillRequirements, minTeamSize, maxTeamSize } =
    getOrderRequirements(order);
  const maxRequiredSkillLevel = Math.max(1, ...skillRequirements.map((r) => r.minLevel));

  const compatibleBays = bays.filter(
    (b) => isBayCompatibleWithOrder(b, order, vehicleCategories).ok,
  );

  const nowMs = Date.now();
  const todayKey = getDayKey(nowMs);
  const availableWorkers = employees
    .filter((w) => isWorkerAvailable(w, nowMs))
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
    const equipmentBlocked =
      requiredEquipmentIds.length > 0 &&
      bays.some((b) => (isBayCompatibleWithOrder(b, order, vehicleCategories).reason || '').startsWith('Équipement requis manquant'));
    return {
      orderId: order.id,
      compatibleBays: [],
      eligibleWorkers,
      requiredServiceIds,
      requiredCategoryIds,
      requiredEquipmentIds,
      minTeamSize,
      maxTeamSize,
      suggestions: [],
      blockingReason: equipmentBlocked
        ? `Aucune baie ne réunit l'équipement requis (${requiredEquipmentIds.map(equipmentLabel).join(', ')}).`
        : 'Aucune baie compatible actuellement disponible.',
    };
  }

  if (availableWorkers.length < minTeamSize) {
    return {
      orderId: order.id,
      compatibleBays,
      eligibleWorkers,
      requiredServiceIds,
      requiredCategoryIds,
      requiredEquipmentIds,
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
      if (workerMeetsSkillLevels(current, skillRequirements)) {
        candidateTeams.push([...current]);
      }
    }
    if (current.length >= targetMax) return;
    for (let i = startIdx; i < teamPool.length; i++) {
      const worker = teamPool[i];
      if (!worker) continue;
      current.push(worker);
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
          const wA = teamPool[i];
          const wB = teamPool[j];
          const wC = teamPool[k];
          if (!wA || !wB || !wC) continue;
          const team = [wA, wB, wC];
          if (workerMeetsSkillLevels(team, skillRequirements)) {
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
      requiredEquipmentIds,
      minTeamSize,
      maxTeamSize,
      suggestions: [],
      blockingReason:
        maxRequiredSkillLevel > 1
          ? `Aucun laveur disponible n'atteint le niveau requis (expérimenté/expert) pour toutes les prestations.`
          : 'Aucun laveur disponible ne couvre toutes les compétences requises.',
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

      const excessLevels = workers.reduce(
        (sum, w) =>
          sum +
          skillRequirements.reduce(
            (s2, r) => s2 + Math.max(0, getWorkerSkillLevel(w, r.serviceId) - r.minLevel),
            0,
          ),
        0,
      );
      const proficiencyBonus = Math.min(15, excessLevels * 3);
      const score =
        50 + sizeFitBonus + specificityBonus + teamBonus + priorityBonus + proficiencyBonus - loadPenalty;

      // Speed gain estimate when multiple workers share the job
      const speedFactor = workers.length > 1 ? 0.85 : 1;
      const estimatedDurationMinutes = Math.max(
        10,
        Math.round(order.estimatedDurationMinutes * speedFactor),
      );

      const reasons: string[] = [
        `${bay.name} compatible ${order.vehicleCategoryName}`,
        workers.length === 1
          ? `${workers[0]!.firstName} couvre toutes les compétences`
          : `Équipe de ${workers.length} laveurs complémentaire`,
      ];
      if (bayRank === vehRank) {
        reasons.push('Gabarit optimal (préserve les grandes baies)');
      }
      if (requiredEquipmentIds.length > 0) {
        reasons.push(
          `Équipement requis réuni (${requiredEquipmentIds.map(equipmentLabel).join(', ')})`,
        );
      }
      if (proficiencyBonus > 0) {
        reasons.push('Équipe au-dessus du niveau requis');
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
    requiredEquipmentIds,
    minTeamSize,
    maxTeamSize,
    suggestions: suggestions.slice(0, 6),
  };
}
