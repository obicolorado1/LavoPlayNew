import { Zap } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useStationData } from '../../context/StationDataContext';
import { assignOrderResourcesAtomic } from '../../services/operationsRepository';
import { sortQueuedOrders } from '../../services/queueService';
import {
  analyzeOrderAllocation,
  computeAutoAllocationPlan,
  isWorkerAvailable,
  type AllocationSuggestion,
} from '../../services/resourceAllocationService';
import { DispatchQueueZone } from './DispatchQueueZone';
import { DispatchSuggestionsPanel } from './DispatchSuggestionsPanel';
import { ResourceAvailabilitySummary } from './ResourceAvailabilitySummary';

interface DispatchCenterViewProps {
  onToast: (msg: string) => void;
}

/**
 * Centre de dispatch : sélection d'un véhicule en file, analyse des
 * combinaisons compatibles, confirmation atomique et lot automatique.
 * Les zones A/B vivent dans des composants dédiés (Phase 8).
 */
export function DispatchCenterView({ onToast }: DispatchCenterViewProps) {
  const { user, actorDisplayName, activeStationId } = useAuth();
  const { washOrders, bays, employees, vehicleCategories } = useStationData();
  const [selectedOrderId, setSelectedOrderId] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const queuedOrders = useMemo(() => sortQueuedOrders(washOrders), [washOrders]);
  const selectedOrder =
    queuedOrders.find((o) => o.id === selectedOrderId) ?? queuedOrders[0] ?? null;

  const analysis = useMemo(() => {
    if (!selectedOrder) return null;
    return analyzeOrderAllocation(selectedOrder, bays, employees, vehicleCategories);
  }, [selectedOrder, bays, employees, vehicleCategories]);

  const autoPlan = useMemo(
    () => computeAutoAllocationPlan(washOrders, bays, employees, vehicleCategories),
    [washOrders, bays, employees, vehicleCategories],
  );

  const handleApplyOne = async (
    orderId: string,
    bayId: string,
    workerIds: string[],
    mode: 'ASSISTED' | 'AUTO',
    reason: string,
  ) => {
    if (!user || !activeStationId) return;
    setBusy(true);
    setError('');
    try {
      await assignOrderResourcesAtomic({
        stationId: activeStationId,
        orderId,
        bayId,
        workerIds,
        allocationMode: mode,
        reason,
        userId: user.uid,
        userName: actorDisplayName,
      });
      onToast('Affectation atomique confirmée.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur d’affectation.');
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmSuggestion = (sug: AllocationSuggestion) => {
    if (!selectedOrder) return;
    void handleApplyOne(
      selectedOrder.id,
      sug.bay.id,
      sug.workers.map((w) => w.id),
      'ASSISTED',
      sug.reasons[0] ?? '',
    );
  };

  const handleRunAutoBatch = async () => {
    if (!user || !activeStationId || autoPlan.length === 0) return;
    setBusy(true);
    setError('');
    let okCount = 0;
    try {
      for (const item of autoPlan) {
        await assignOrderResourcesAtomic({
          stationId: activeStationId,
          orderId: item.order.id,
          bayId: item.suggestion.bay.id,
          workerIds: item.suggestion.workers.map((w) => w.id),
          allocationMode: 'AUTO',
          reason: 'Affectation automatique sans conflit',
          userId: user.uid,
          userName: `${actorDisplayName} (Auto)`,
        });
        okCount++;
      }
      onToast(`${okCount} véhicule(s) affecté(s) automatiquement.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Un conflit a interrompu le lot.');
    } finally {
      setBusy(false);
    }
  };

  const freeBaysCount = bays.filter((b) => b.isActive && b.status === 'AVAILABLE').length;
  const freeWorkersCount = employees.filter((w) => isWorkerAvailable(w)).length;

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            Centre de dispatch
          </h2>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            {queuedOrders.length} en attente · {freeBaysCount} baie(s) libre(s) · {freeWorkersCount} laveur(s) prêt(s)
          </p>
        </div>

        <button
          type="button"
          disabled={busy || autoPlan.length === 0}
          onClick={() => void handleRunAutoBatch()}
          className="min-h-[42px] px-4 rounded-xl bg-sky-600 hover:bg-sky-500 disabled:opacity-45 text-white text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-auto"
        >
          <Zap className="w-4 h-4" />
          <span>Affecter automatiquement ({autoPlan.length})</span>
        </button>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-600 dark:text-rose-300">
          {error}
        </div>
      )}

      {/* 2-Zone Dispatch Board */}
      <div className="grid lg:grid-cols-12 gap-5">
        <DispatchQueueZone
          queuedOrders={queuedOrders}
          selectedOrderId={selectedOrder?.id ?? null}
          onSelect={setSelectedOrderId}
        />

        {/* Zone B: Suggested combos & live resources */}
        <section className="lg:col-span-7 space-y-4">
          <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300">
            Zone B — Propositions &amp; ressources compatibles
          </h3>

          {selectedOrder && analysis && (
            <DispatchSuggestionsPanel
              order={selectedOrder}
              analysis={analysis}
              busy={busy}
              onConfirm={handleConfirmSuggestion}
            />
          )}

          <ResourceAvailabilitySummary bays={bays} employees={employees} />
        </section>
      </div>
    </div>
  );
}
