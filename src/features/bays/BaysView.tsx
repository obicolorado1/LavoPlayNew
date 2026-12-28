import { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useStationData } from '../../context/StationDataContext';
import { useNowTick } from '../../hooks/useNowTick';
import { updateBayStatus } from '../../services/catalogRepository';
import { BAY_STATUS_META } from '../../services/washWorkflowService';
import type { Bay, BayStatus } from '../../types/domain';
import { BayCard } from './BayCard';
import { BayReleaseModal } from './BayReleaseModal';

interface BaysViewProps {
  onOpenOrder: (orderId: string) => void;
  onToast: (msg: string) => void;
}

/**
 * Plan des baies : occupation en temps réel et changements de statut.
 * Les cartes vivent dans BayCard et la libération synchronisée d'une
 * baie occupée dans BayReleaseModal (Phase 8) ; les actions de
 * statut restent ici.
 */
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

  const handleRequestRelease = (bay: Bay) => {
    setReleaseBay(bay);
    setReleaseTarget('MAINTENANCE');
    setReleaseReason('');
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
          {bays.map((bay, idx) => (
            <BayCard
              key={bay.id}
              bay={bay}
              index={idx}
              serviceCategories={serviceCategories}
              washOrders={washOrders}
              nowMs={nowMs}
              busy={busyBayId === bay.id}
              onOpenOrder={onOpenOrder}
              onStatusChange={(bayId, status) => void handleStatusChange(bayId, status)}
              onRequestRelease={handleRequestRelease}
            />
          ))}
        </div>
      )}

      <BayReleaseModal
        bay={releaseBay}
        target={releaseTarget}
        onTargetChange={setReleaseTarget}
        reason={releaseReason}
        onReasonChange={setReleaseReason}
        busy={busyBayId === releaseBay?.id}
        onClose={() => setReleaseBay(null)}
        onConfirm={() => void handleConfirmRelease()}
      />
    </div>
  );
}
