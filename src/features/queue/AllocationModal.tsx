import { AlertTriangle, Check, CheckCircle2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { ModalSheet } from '../../components/ui/ModalSheet';
import { useAuth } from '../../context/AuthContext';
import { useStationData } from '../../context/StationDataContext';
import { formatDuration } from '../../lib/format';
import { assignOrderResourcesAtomic, reassignOrderResourcesAtomic } from '../../services/operationsRepository';
import {
  analyzeOrderAllocation,
  isBayCompatibleWithOrder,
  isWorkerAvailable,
  workerCoversSkills,
} from '../../services/resourceAllocationService';
import type { WashOrder } from '../../types/domain';

interface AllocationModalProps {
  order: WashOrder | null;
  onClose: () => void;
  onAssigned?: (msg: string) => void;
}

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
          <div className="space-y-3">
            {analysis.suggestions.length === 0 ? (
              <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-amber-800 dark:text-amber-300">
                    {analysis.blockingReason || 'Aucune combinaison compatible actuellement.'}
                  </p>
                  <p className="mt-1 text-xs text-amber-700/90 dark:text-amber-300/80">
                    Libérez une baie ou vérifiez les disponibilités et compétences de l’équipe.
                  </p>
                </div>
              </div>
            ) : (
              analysis.suggestions.map((sug, idx) => (
                <div
                  key={sug.key}
                  className={`p-4 rounded-xl border transition-colors ${
                    idx === 0
                      ? 'border-sky-500/60 bg-sky-500/8'
                      : 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#090D14]'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
                        <span>{sug.bay.name}</span>
                        {idx === 0 && (
                          <span className="text-xs font-medium text-sky-600 dark:text-sky-400">
                            · Recommandé
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                        Équipe : {sug.workers.map((w) => w.firstName).join(', ')} · ~
                        {formatDuration(sug.estimatedDurationMinutes)}
                      </p>
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        {sug.reasons.join(' · ')}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={!!submittingKey}
                      onClick={() =>
                        void handleAssign(
                          sug.bay.id,
                          sug.workers.map((w) => w.id),
                          'ASSISTED',
                          sug.key,
                          sug.reasons[0],
                        )
                      }
                      className="min-h-[42px] px-4 rounded-xl bg-sky-600 hover:bg-sky-500 disabled:opacity-60 text-white text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {submittingKey === sug.key ? 'Affectation…' : 'Valider'}
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        ) : (
          <div className="space-y-4">
            <div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
                Choisir une baie compatible
              </p>
              <div className="grid sm:grid-cols-2 gap-2">
                {bays.map((b) => {
                  const check = isBayCompatibleWithOrder(b, order, vehicleCategories);
                  const selected = manualBayId === b.id;
                  return (
                    <button
                      key={b.id}
                      type="button"
                      disabled={!check.ok && !(canOverride && b.isActive && b.status === 'AVAILABLE')}
                      onClick={() => setManualBayId(b.id)}
                      className={`p-3 rounded-xl border text-left transition-colors ${
                        !check.ok && !(canOverride && b.isActive && b.status === 'AVAILABLE')
                          ? 'opacity-45 cursor-not-allowed border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-[#090D14]'
                          : selected
                            ? 'border-sky-500 bg-sky-500/10 cursor-pointer'
                            : 'border-slate-200 dark:border-slate-700 hover:border-slate-400 cursor-pointer'
                      }`}
                    >
                      <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                        {b.name}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 truncate">
                        {check.ok ? `Libre · Max ${b.vehicleSizeLimit}` : check.reason}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
                Choisir les laveurs (min {analysis.minTeamSize})
              </p>
              <div className="space-y-2">
                {employees.map((emp) => {
                  const avail = isWorkerAvailable(emp);
                  const selected = manualWorkerIds.includes(emp.id);
                  return (
                    <button
                      key={emp.id}
                      type="button"
                      disabled={!avail}
                      onClick={() => toggleWorker(emp.id)}
                      className={`w-full p-3 rounded-xl border flex items-center justify-between gap-3 text-left transition-colors ${
                        !avail
                          ? 'opacity-45 cursor-not-allowed border-slate-200 dark:border-slate-800'
                          : selected
                            ? 'border-sky-500 bg-sky-500/10 cursor-pointer'
                            : 'border-slate-200 dark:border-slate-700 cursor-pointer'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-900 dark:text-white">
                          {emp.firstName} {emp.lastName}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {emp.skillServiceIds.length} compétence(s) · Charge {emp.currentAssignmentCount}/{emp.maxConcurrentAssignments}
                        </p>
                      </div>
                      <span
                        className={`w-5 h-5 rounded-md border inline-flex items-center justify-center shrink-0 ${
                          selected
                            ? 'border-sky-500 bg-sky-500 text-white'
                            : 'border-slate-300 dark:border-slate-600'
                        }`}
                      >
                        {selected && <Check className="w-3.5 h-3.5" />}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {manualBayId && manualWorkerIds.length > 0 && !manualSkillsOk && (
              <p className="text-xs text-rose-500 flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>L’équipe choisie ne couvre pas toutes les compétences requises.</span>
              </p>
            )}

            {canOverride && manualBlocked && (
              <div className="p-3 rounded-xl border border-amber-500/40 bg-amber-500/10 space-y-2">
                <label className="flex items-center gap-2 text-xs font-medium text-amber-800 dark:text-amber-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={overrideEnabled}
                    onChange={(e) => setOverrideEnabled(e.target.checked)}
                    className="h-4 w-4 accent-amber-600"
                  />
                  <span>Forcer malgré les incompatibilités (dérogation responsable)</span>
                </label>
                {overrideEnabled && (
                  <>
                    <p className="text-[11px] text-amber-700 dark:text-amber-300/90">
                      La baie, la prestation ou les compétences ne sont pas toutes compatibles.
                      La dérogation et son motif seront enregistrés dans l’affectation et
                      l’historique.
                    </p>
                    <textarea
                      value={overrideReasonInput}
                      onChange={(e) => setOverrideReasonInput(e.target.value)}
                      placeholder="Motif de la dérogation (8 caractères minimum)…"
                      rows={2}
                      className="w-full px-3 py-2 rounded-lg bg-white dark:bg-[#090D14] border border-amber-500/40 text-sm"
                    />
                  </>
                )}
              </div>
            )}
            {!canOverride && manualBlocked && (
              <p className="text-xs text-rose-500">
                Seul un propriétaire ou un responsable peut déroger aux incompatibilités.
              </p>
            )}

            <button
              type="button"
              disabled={!canConfirmManual || !!submittingKey}
              onClick={() =>
                void handleAssign(manualBayId, manualWorkerIds, 'MANUAL', 'manual', 'Sélection manuelle')
              }
              className="w-full min-h-[46px] rounded-xl bg-sky-600 hover:bg-sky-500 disabled:opacity-50 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Confirmer l’affectation manuelle</span>
            </button>
          </div>
        )}
      </div>
    </ModalSheet>
  );
}
