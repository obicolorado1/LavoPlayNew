import { useState } from 'react';
import { ModalSheet } from '../../components/ui/ModalSheet';
import { useAuth } from '../../context/AuthContext';
import { useStationData } from '../../context/StationDataContext';
import { useNowTick } from '../../hooks/useNowTick';
import { formatClockTime, formatDuration, formatElapsedSince } from '../../lib/format';
import { updateBayStatus } from '../../services/catalogRepository';
import { BAY_STATUS_META } from '../../services/washWorkflowService';
import type { Bay, BayStatus } from '../../types/domain';

const BAY_IMAGES = [
  '/src/assets/images/bay_exterior_foam_1798472740503.jpg',
  '/src/assets/images/bay_detailing_suv_1798472740618.jpg',
];

interface BaysViewProps {
  onOpenOrder: (orderId: string) => void;
  onToast: (msg: string) => void;
}

export function BaysView({ onOpenOrder, onToast }: BaysViewProps) {
  const { user, actorDisplayName, activeStationId } = useAuth();
  const { bays, serviceCategories, washOrders } = useStationData();
  const nowMs = useNowTick();
  const [busyBayId, setBusyBayId] = useState('');
  const [releaseBay, setReleaseBay] = useState<Bay | null>(null);
  const [releaseTarget, setReleaseTarget] = useState<'AVAILABLE' | 'CLEANING' | 'MAINTENANCE'>(
    'MAINTENANCE',
  );
  const [releaseReason, setReleaseReason] = useState('');

  const handleStatusChange = async (bayId: string, status: BayStatus) => {
    if (!activeStationId) return;
    setBusyBayId(bayId);
    try {
      await updateBayStatus(activeStationId, bayId, status);
      onToast(`Baie passée en « ${BAY_STATUS_META[status].label} ».`);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Impossible de changer le statut de la baie.');
    } finally {
      setBusyBayId('');
    }
  };

  const handleConfirmRelease = async () => {
    if (!activeStationId || !user || !releaseBay) return;
    setBusyBayId(releaseBay.id);
    try {
      const res = await updateBayStatus(activeStationId, releaseBay.id, releaseTarget, {
        releaseLinkedOrder: {
          userId: user.uid,
          userName: actorDisplayName,
          reason: releaseReason,
        },
      });
      if (res.releasedOrderTicket) {
        onToast(
          `${releaseBay.name} → ${BAY_STATUS_META[releaseTarget].label} · ${res.releasedOrderTicket} remis en file (${res.releasedWorkerCount} laveur(s) libéré(s)).`,
        );
      } else {
        onToast(`${releaseBay.name} passée en « ${BAY_STATUS_META[releaseTarget].label} ».`);
      }
      setReleaseBay(null);
      setReleaseReason('');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Impossible de libérer la baie.');
    } finally {
      setBusyBayId('');
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
          Plan des baies
        </h2>
        <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
          {bays.filter((b) => b.status === 'AVAILABLE').length} disponible(s) ·{' '}
          {bays.filter((b) => b.status === 'OCCUPIED' || b.status === 'RESERVED').length} active(s)
        </p>
      </div>

      {bays.length === 0 ? (
        <div className="p-10 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 text-center text-sm text-slate-500 dark:text-slate-400">
          Aucune baie configurée. Créez vos emplacements dans Paramètres.
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-4 lg:gap-5">
          {bays.map((bay, idx) => {
            const meta = BAY_STATUS_META[bay.status];
            const isOccupied = bay.status === 'OCCUPIED' || bay.status === 'RESERVED';
            const elapsedMin = bay.startedAtMs
              ? Math.max(0, Math.floor((nowMs - bay.startedAtMs) / 60000))
              : 0;
            const remainingMin =
              bay.estimatedDurationMinutes && bay.startedAtMs
                ? Math.max(0, bay.estimatedDurationMinutes - elapsedMin)
                : 0;
            const catNames = bay.compatibleServiceCategoryIds
              .map((cid) => serviceCategories.find((c) => c.id === cid)?.name)
              .filter(Boolean);
            const linkedOrder = bay.currentWashOrderId
              ? washOrders.find((o) => o.id === bay.currentWashOrderId)
              : undefined;
            const linkedServices = linkedOrder?.servicesSnapshot
              .map((s) => s.serviceName)
              .join(' · ');

            return (
              <div
                key={bay.id}
                className="rounded-2xl overflow-hidden bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 flex flex-col"
              >
                <div className="relative h-36 bg-slate-900 overflow-hidden">
                  <img
                    src={BAY_IMAGES[idx % BAY_IMAGES.length]}
                    alt={bay.name}
                    referrerPolicy="no-referrer"
                    className={`w-full h-full object-cover transition-opacity ${
                      isOccupied ? 'opacity-90' : 'opacity-45'
                    }`}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#090D14]/90 via-[#090D14]/35 to-transparent" />
                  <div className="absolute inset-x-4 bottom-3 flex items-end justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-mono text-xs text-slate-300">
                        {bay.code} · Max {bay.vehicleSizeLimit}
                      </p>
                      <h3 className="font-display text-lg font-semibold text-white truncate">
                        {bay.name}
                      </h3>
                    </div>
                    <span className={`text-xs font-semibold shrink-0 ${meta.textClass}`}>
                      {meta.label}
                    </span>
                  </div>
                </div>

                <div className="p-4 flex-1 flex flex-col justify-between gap-4">
                  <div className="space-y-2 text-xs">
                    {isOccupied && bay.currentWashOrderId ? (
                      <>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                            {bay.currentVehicleLabel}
                          </span>
                          <span className="font-mono text-slate-500 dark:text-slate-400 shrink-0">
                            {bay.currentTicketNumber}
                          </span>
                        </div>
                        <p className="text-slate-500 dark:text-slate-400">
                          Équipe : {(bay.currentWorkerNames ?? []).join(', ') || '—'}
                        </p>
                        <p className="text-slate-500 dark:text-slate-400">
                          Prestations : {linkedServices || '—'}
                        </p>
                        <p className="text-slate-500 dark:text-slate-400">
                          Immatriculation :{' '}
                          {bay.currentRegistration || linkedOrder?.registrationNumber || '—'}
                          {bay.assignedAtMs ? ` · Affectée ${formatClockTime(bay.assignedAtMs)}` : ''}
                        </p>
                        <p className="font-mono tabular-nums text-slate-600 dark:text-slate-300">
                          {bay.startedAtMs
                            ? `Écoulé ${formatElapsedSince(bay.startedAtMs, nowMs)} · Restant ~${formatDuration(remainingMin)}`
                            : 'Réservée — en attente de démarrage'}
                        </p>
                      </>
                    ) : (
                      <>
                        <p className="text-slate-600 dark:text-slate-300">
                          {bay.equipmentLabel || 'Équipement standard'}
                        </p>
                        <p className="text-slate-500 dark:text-slate-400">
                          {catNames.length > 0 ? catNames.join(' · ') : 'Toutes catégories de services'}
                        </p>
                      </>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-100 dark:border-slate-800/80">
                    {isOccupied && bay.currentWashOrderId ? (
                      <div className="flex items-center gap-2 w-full">
                        <button
                          type="button"
                          onClick={() => onOpenOrder(bay.currentWashOrderId!)}
                          className="flex-1 min-h-[40px] rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold cursor-pointer"
                        >
                          Ouvrir le dossier
                        </button>
                        <button
                          type="button"
                          disabled={busyBayId === bay.id}
                          onClick={() => {
                            setReleaseBay(bay);
                            setReleaseTarget('MAINTENANCE');
                            setReleaseReason('');
                          }}
                          className="min-h-[40px] px-3 rounded-xl border border-rose-500/40 text-rose-600 dark:text-rose-400 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          Libérer
                        </button>
                      </div>
                    ) : (
                      <div className="grid grid-cols-3 gap-1.5 w-full">
                        {(
                          [
                            { status: 'AVAILABLE', label: 'Libre' },
                            { status: 'CLEANING', label: 'Nettoyage' },
                            { status: 'MAINTENANCE', label: 'Maint.' },
                          ] as { status: BayStatus; label: string }[]
                        ).map((opt) => (
                          <button
                            key={opt.status}
                            type="button"
                            disabled={busyBayId === bay.id || bay.status === opt.status}
                            onClick={() => void handleStatusChange(bay.id, opt.status)}
                            className={`min-h-[38px] rounded-lg text-xs font-medium border cursor-pointer transition-colors disabled:cursor-default ${
                              bay.status === opt.status
                                ? 'border-sky-500 bg-sky-500/10 text-sky-600 dark:text-sky-300'
                                : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <ModalSheet
        open={!!releaseBay}
        onClose={() => setReleaseBay(null)}
        title={releaseBay ? `Libérer ${releaseBay.name}` : ''}
        subtitle={
          releaseBay?.currentTicketNumber
            ? `Dossier ${releaseBay.currentTicketNumber} · ${releaseBay.currentVehicleLabel}`
            : undefined
        }
      >
        {releaseBay && (
          <div className="space-y-4">
            <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-800 dark:text-amber-200 leading-relaxed">
              Le dossier <strong>{releaseBay.currentTicketNumber}</strong> sera remis en file
              d’attente et l’équipe (
              {(releaseBay.currentWorkerNames ?? []).join(', ') || 'laveurs affectés'}) sera
              automatiquement libérée en une seule transaction.
            </div>

            <div className="space-y-1.5">
              <p className="text-xs font-medium text-slate-500">Nouveau statut de la baie</p>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { status: 'MAINTENANCE', label: 'Maintenance' },
                    { status: 'CLEANING', label: 'Nettoyage' },
                    { status: 'AVAILABLE', label: 'Disponible' },
                  ] as { status: 'AVAILABLE' | 'CLEANING' | 'MAINTENANCE'; label: string }[]
                ).map((opt) => (
                  <button
                    key={opt.status}
                    type="button"
                    onClick={() => setReleaseTarget(opt.status)}
                    className={`min-h-[40px] rounded-xl border text-xs font-medium cursor-pointer ${
                      releaseTarget === opt.status
                        ? 'border-sky-500 bg-sky-500/10 text-sky-600 dark:text-sky-300'
                        : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <label className="block">
              <span className="text-xs font-medium text-slate-500">Motif (optionnel)</span>
              <textarea
                rows={2}
                value={releaseReason}
                onChange={(e) => setReleaseReason(e.target.value)}
                placeholder="Ex. Panne Kärcher, coupure d’eau, transfert urgent…"
                className="mt-1 w-full p-3 rounded-xl bg-slate-50 dark:bg-[#090D14] border border-slate-200 dark:border-slate-700 text-sm resize-none"
              />
            </label>

            <button
              type="button"
              disabled={busyBayId === releaseBay.id}
              onClick={() => void handleConfirmRelease()}
              className="w-full min-h-[44px] rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-sm font-semibold cursor-pointer"
            >
              {busyBayId === releaseBay.id
                ? 'Libération en cours…'
                : 'Confirmer la libération synchronisée'}
            </button>
          </div>
        )}
      </ModalSheet>
    </div>
  );
}
