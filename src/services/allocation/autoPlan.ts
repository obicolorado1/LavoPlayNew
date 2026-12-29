import { type Bay, type Employee, type VehicleCategory, type WashOrder } from '../../types/domain';
import { sortQueuedOrders } from '../queueService';
import { type AllocationSuggestion } from './compatibility';
import { analyzeOrderAllocation } from './analysis';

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
