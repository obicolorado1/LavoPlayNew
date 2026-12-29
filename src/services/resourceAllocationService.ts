/**
 * Baril de compatibilité (Phase 8) : l'API publique reste
 * `./resourceAllocationService`, l'implémentation est découpée dans
 * `./allocation/` (compatibilités, analyse/scoring, plan automatique).
 */
export {
  getOrderRequirements,
  getWorkerSkillLevel,
  isBayCompatibleWithOrder,
  isWorkerAvailable,
  isWorkerOnShift,
  workerCoversSkills,
  workerMeetsSkillLevels,
  type AllocationSuggestion,
  type OrderAllocationAnalysis,
} from './allocation/compatibility';
export { analyzeOrderAllocation } from './allocation/analysis';
export { computeAutoAllocationPlan } from './allocation/autoPlan';
