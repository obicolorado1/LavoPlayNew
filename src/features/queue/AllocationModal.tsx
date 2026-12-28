import { useMemo, useState } from 'react';
import { ModalSheet } from '../../components/ui/ModalSheet';
import { useAuth } from '../../context/AuthContext';
import { useStationData } from '../../context/StationDataContext';
import { formatDuration } from '../../lib/format';
import { assignOrderResourcesAtomic, reassignOrderResourcesAtomic } from '../../services/operationsRepository';
import {
  analyzeOrderAllocation,
  isBayCompatibleWithOrder,
  workerCoversSkills,
} from '../../services/resourceAllocationService';
import type { WashOrder } from '../../types/domain';
import { AllocationSuggestions } from './AllocationSuggestions';
import { ManualAllocationForm } from './ManualAllocationForm';

interface AllocationModalProps {
  order: WashOrder | null;
  onClose: () => void;
  onAssigned?: (msg: string) => void;
}

/**
 * Affectation/réaffectation atomique des ressources : analyse des
 * combinaisons compatibles, modes assisté et manuel, dérogation §8.5.
 * La présentation des deux modes vit dans AllocationSuggestions et
 * ManualAllocationForm (Phase 8).
 */
export function AllocationModal({ order, onClose, onAssigned }: AllocationModalProps) {
  const { user, actorDisplayName, activeStationId, role } = useAuth();
  const { bays, employees, vehicleCategories } = useStationData();
  const [mode, setMode] = useState<'assisted' | 'manual'>('assisted');
  const [manualBayId, setManualBayId] = useState('');
  const [manualWorkerIds, setManualWorkerIds] = useState<string[]>([]);
  const [submittingKey, setSubmittingKey] = useState('');
  const [error, setError] = useState('');
  const [overrideEnabled, setOverrideEnabled] = useState(false);
  const [overrideReasonInput, setOverrideReasonInput] = useState('');

  const isReassign = order?.status === 'ASSIGNED' || order?.status === 'IN_PROGRESS';

  const analysis = useMemo(() => {
    if (!order) return null;
    const virtualBays = isReassign
      ? bays.map((b) =>
          b.id === order.activeBayId ? { ...b, status: 'AVAILABLE' as const } : b,
        )
      : bays;
    const virtualEmployees = isReassign
      ? employees.map((e) =>
          order.activeWorkerIds?.includes(e.id)
            ? {
                ...e,
                currentAssignmentCount: Math.max(0, e.currentAssignmentCount - 1),
                status: e.status === 'BUSY' ? ('AVAILABLE' as const) : e.status,
              }
            : e,
        )
      : employees;
    return analyzeOrderAllocation(order, virtualBays, virtualEmployees, vehicleCategories);
  }, [order, isReassign, bays, employees, vehicleCategories]);

  if (!order || !analysis) return null;

  const toggleWorker = (id: string) => {
    setManualWorkerIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : prev.length < 5 ? [...prev, id] : prev,
    );
  };

  const manualBay = bays.find((b) => b.id === manualBayId);
  const manualWorkers = employees.filter((e) => manualWorkerIds.includes(e.id));
  const manualBayCheck = manualBay
    ? isBayCompatibleWithOrder(
        isReassign && manualBay.id === order.activeBayId
          ? { ...manualBay, status: 'AVAILABLE' }
          : manualBay,
        order,
        vehicleCategories,
      )
    : { ok: false, reason: 'Sélectionnez une baie.' };
  const manualSkillsOk = workerCoversSkills(manualWorkers, analysis.requiredServiceIds);
  // Dérogation (§8.5) : réservée OWNER/MANAGER, motif ≥ 8 car. enregistré
  // dans l'affectation. Disponibilité, capacité et bornes d'équipe restent bloquantes.
  const canOverride = role === 'OWNER' || role === 'MANAGER';
  const manualBlocked =
    (manualBay ? !manualBayCheck.ok : false) || (manualWorkers.length > 0 && !manualSkillsOk);
  const overrideActive =
    canOverride && overrideEnabled && overrideReasonInput.trim().length >= 8;
  const canConfirmManual =
    manualWorkers.length >= analysis.minTeamSize &&
    manualWorkers.length <= analysis.maxTeamSize &&
    (manualBlocked
      ? overrideActive && !!manualBay
      : manualBayCheck.ok && manualSkillsOk);

  const handleAssign = async (
    bayId: string,
    workerIds: string[],
    allocationMode: 'ASSISTED' | 'MANUAL',
    key: string,
    reason?: string,
  ) => {
    if (!user || !activeStationId) return;
    setSubmittingKey(key);
    setError('');
    try {
      const payload = {
        stationId: activeStationId,
        orderId: order.id,
        bayId,
        workerIds,
        allocationMode,
        reason,
        overrideReason:
          allocationMode === 'MANUAL' && overrideActive ? overrideReasonInput.trim() : undefined,
        userId: user.uid,
        userName: actorDisplayName,
      };
      if (isReassign) {
        await reassignOrderResourcesAtomic(payload);
        onAssigned?.(`${order.ticketNumber} réaffecté avec succès.`);
      } else {
        await assignOrderResourcesAtomic(payload);
        onAssigned?.(`${order.ticketNumber} affecté avec succès.`);
      }
      setManualBayId('');
      setManualWorkerIds([]);
      setOverrideEnabled(false);
      setOverrideReasonInput('');
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Conflit lors de l’affectation.');
    } finally {
      setSubmittingKey('');
    }
  };

  return (
    <ModalSheet
      open={!!order}
      onClose={onClose}
      title={isReassign ? `Réaffecter ${order.ticketNumber}` : `Affecter ${order.ticketNumber}`}
      subtitle={`${order.vehicleLabel} · ${order.vehicleCategoryName} · ~${formatDuration(order.estimatedDurationMinutes)}`}
      maxWidthClass="max-w-2xl"
    >
      <div className="space-y-4">
        <div className="text-xs text-slate-500 dark:text-slate-400">
          Prestations :{' '}
          <span className="text-slate-800 dark:text-slate-200 font-medium">
            {order.servicesSnapshot.map((s) => s.serviceName).join(' · ')}
          </span>
        </div>

        {/* Mode Switcher */}
        <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-100 dark:bg-[#090D14]">
          <button
            type="button"
            onClick={() => setMode('assisted')}
            className={`min-h-[40px] rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
              mode === 'assisted'
                ? 'bg-white dark:bg-[#1E293B] text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Suggestions ({analysis.suggestions.length})
          </button>
          <button
            type="button"
            onClick={() => setMode('manual')}
            className={`min-h-[40px] rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
              mode === 'manual'
                ? 'bg-white dark:bg-[#1E293B] text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Sélection manuelle
          </button>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-600 dark:text-rose-300">
            {error}
          </div>
        )}

        {mode === 'assisted' ? (
          <AllocationSuggestions
            analysis={analysis}
            submittingKey={submittingKey}
            onValidate={(sug) =>
              void handleAssign(
                sug.bay.id,
                sug.workers.map((w) => w.id),
                'ASSISTED',
                sug.key,
                sug.reasons[0],
              )
            }
          />
        ) : (
          <ManualAllocationForm
            order={order}
            bays={bays}
            employees={employees}
            vehicleCategories={vehicleCategories}
            minTeamSize={analysis.minTeamSize}
            manualBayId={manualBayId}
            onSelectBay={setManualBayId}
            manualWorkerIds={manualWorkerIds}
            onToggleWorker={toggleWorker}
            manualSkillsOk={manualSkillsOk}
            canOverride={canOverride}
            manualBlocked={manualBlocked}
            overrideEnabled={overrideEnabled}
            onOverrideEnabledChange={setOverrideEnabled}
            overrideReason={overrideReasonInput}
            onOverrideReasonChange={setOverrideReasonInput}
            canConfirmManual={canConfirmManual}
            submitting={!!submittingKey}
            onConfirm={() =>
              void handleAssign(manualBayId, manualWorkerIds, 'MANUAL', 'manual', 'Sélection manuelle')
            }
          />
        )}
      </div>
    </ModalSheet>
  );
}
