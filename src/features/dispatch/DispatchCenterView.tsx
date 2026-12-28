import { CheckCircle2, Zap } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useStationData } from '../../context/StationDataContext';
import { formatDuration } from '../../lib/format';
import { assignOrderResourcesAtomic } from '../../services/operationsRepository';
import { sortQueuedOrders } from '../../services/queueService';
import {
  analyzeOrderAllocation,
  computeAutoAllocationPlan,
  isWorkerAvailable,
} from '../../services/resourceAllocationService';
import { BAY_STATUS_META, EMPLOYEE_STATUS_META } from '../../services/washWorkflowService';

interface DispatchCenterViewProps {
  onToast: (msg: string) => void;
}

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
  const freeWorkersCount = employees.filter(isWorkerAvailable).length;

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
        {/* Zone A: Queue vehicles */}
        <section className="lg:col-span-5 space-y-3">
          <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300">
            Zone A — Véhicules à affecter
          </h3>
          {queuedOrders.length === 0 ? (
            <div className="p-8 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 text-sm text-slate-500 dark:text-slate-400 text-center">
              Aucun véhicule en attente.
            </div>
          ) : (
            <div className="space-y-2.5">
              {queuedOrders.map((ord, idx) => {
                const isSelected = selectedOrder?.id === ord.id;
                return (
                  <button
                    key={ord.id}
                    type="button"
                    onClick={() => setSelectedOrderId(ord.id)}
                    className={`w-full p-4 rounded-2xl border text-left transition-colors cursor-pointer ${
                      isSelected
                        ? 'border-sky-500 bg-sky-500/10'
                        : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400 font-mono">
                      <span>#{idx + 1} · {ord.ticketNumber}</span>
                      <span>{formatDuration(ord.estimatedDurationMinutes)}</span>
                    </div>
                    <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-white truncate">
                      {ord.vehicleLabel} · {ord.vehicleCategoryName}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 truncate">
                      {ord.servicesSnapshot.map((s) => s.serviceName).join(' · ')}
                    </p>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* Zone B: Suggested combos & live resources */}
        <section className="lg:col-span-7 space-y-4">
          <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300">
            Zone B — Propositions &amp; ressources compatibles
          </h3>

          {selectedOrder && analysis && (
            <div className="p-5 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 space-y-3">
              <div className="pb-3 border-b border-slate-200 dark:border-slate-800">
                <p className="text-sm font-semibold text-slate-900 dark:text-white">
                  Suggestions pour {selectedOrder.ticketNumber} ({selectedOrder.vehicleLabel})
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Les propositions ne réservent rien tant qu’elles ne sont pas confirmées.
                </p>
              </div>

              {analysis.suggestions.length === 0 ? (
                <p className="text-sm text-amber-600 dark:text-amber-400 py-2">
                  {analysis.blockingReason || 'Aucune combinaison disponible.'}
                </p>
              ) : (
                <div className="space-y-2.5">
                  {analysis.suggestions.slice(0, 3).map((sug, i) => (
                    <div
                      key={sug.key}
                      className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#090D14] border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900 dark:text-white">
                          {sug.bay.name} + {sug.workers.map((w) => w.firstName).join(' & ')}
                          {i === 0 ? ' · Meilleur choix' : ''}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                          {sug.reasons.join(' · ')}
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          void handleApplyOne(
                            selectedOrder.id,
                            sug.bay.id,
                            sug.workers.map((w) => w.id),
                            'ASSISTED',
                            sug.reasons[0],
                          )
                        }
                        className="min-h-[40px] px-4 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Confirmer</span>
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Resource Availability Summary */}
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="p-4 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800">
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 pb-2 border-b border-slate-200 dark:border-slate-800">
                Baies
              </p>
              <div className="divide-y divide-slate-100 dark:divide-slate-800/70">
                {bays.map((b) => (
                  <div key={b.id} className="py-2.5 flex items-center justify-between gap-2 text-xs">
                    <span className="font-medium text-slate-800 dark:text-slate-200 truncate">
                      {b.name}
                    </span>
                    <span className={`font-semibold shrink-0 ${BAY_STATUS_META[b.status].textClass}`}>
                      {BAY_STATUS_META[b.status].label}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800">
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 pb-2 border-b border-slate-200 dark:border-slate-800">
                Laveurs
              </p>
              <div className="divide-y divide-slate-100 dark:divide-slate-800/70">
                {employees.map((e) => (
                  <div key={e.id} className="py-2.5 flex items-center justify-between gap-2 text-xs">
                    <span className="font-medium text-slate-800 dark:text-slate-200 truncate">
                      {e.firstName} {e.lastName}
                    </span>
                    <span className={`font-semibold shrink-0 ${EMPLOYEE_STATUS_META[e.status].textClass}`}>
                      {EMPLOYEE_STATUS_META[e.status].label}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
