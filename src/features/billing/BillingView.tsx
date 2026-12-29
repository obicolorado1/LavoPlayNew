import { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useStationData } from '../../context/StationDataContext';
import { listMyBillingRequests } from '../../services/saasRepository';
import type { BillingCycle, BillingRequest, PlanId } from '../../types/domain';
import { BillingInvoicesHistory } from './BillingInvoicesHistory';
import { BillingPlansGrid } from './BillingPlansGrid';
import { BillingRequestsHistory } from './BillingRequestsHistory';
import { CurrentPlanCard } from './CurrentPlanCard';
import { UpgradeRequestModal } from './UpgradeRequestModal';

type PaidPlanId = Exclude<PlanId, 'FREE_TRIAL'>;

/**
 * Abonnement & facturation : forfait actuel et quotas, grille tarifaire,
 * demandes d'activation et factures. Les sections vivent dans des
 * composants dédiés du même dossier (Phase 8).
 */
export function BillingView({ onToast }: { onToast: (msg: string) => void }) {
  const { user, activeStationId } = useAuth();
  const { station } = useStationData();
  const [cycle, setCycle] = useState<BillingCycle>(station?.billingCycle ?? 'MONTHLY');
  const [requests, setRequests] = useState<BillingRequest[]>([]);
  const [selectedPlan, setSelectedPlan] = useState<PaidPlanId | null>(null);

  const loadRequests = async () => {
    if (!user) return;
    try {
      const rows = await listMyBillingRequests(user.uid);
      setRequests(rows.filter((r) => r.stationId === activeStationId));
    } catch {
      setRequests([]);
    }
  };

  useEffect(() => {
    void loadRequests();
  }, [user?.uid, activeStationId]);

  const status = station?.subscriptionStatus ?? 'TRIALING';

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
          Abonnement &amp; facturation
        </h2>
        <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
          Suivez vos quotas mensuels, changez de forfait et consultez vos factures SaaS.
        </p>
      </div>

      <CurrentPlanCard />

      <BillingPlansGrid
        cycle={cycle}
        onCycleChange={setCycle}
        currentPlanId={station?.planId}
        status={status}
        onSelectPlan={setSelectedPlan}
      />

      <BillingRequestsHistory requests={requests} />

      <BillingInvoicesHistory />

      <UpgradeRequestModal
        plan={selectedPlan}
        cycle={cycle}
        onClose={() => setSelectedPlan(null)}
        onSubmitted={() => {
          onToast('Demande d’activation transmise pour validation.');
          void loadRequests();
        }}
      />
    </div>
  );
}
