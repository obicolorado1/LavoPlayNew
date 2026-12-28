import { RefreshCw, Shield } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { getMonthlyOrderCount, SAAS_PLANS } from '../../lib/saasPlans';
import {
  approveBillingRequestAtomic,
  extendTrialAdmin,
  listAllBillingRequestsAdmin,
  listAllStationsAdmin,
  rejectBillingRequest,
  toggleStationSuspendAdmin,
  updateStationPlanAdmin,
} from '../../services/saasRepository';
import type { BillingCycle, BillingRequest, PlanId, Station } from '../../types/domain';
import { AdminKpis, type AdminMetrics } from './AdminKpis';
import { PendingRequestsQueue } from './PendingRequestsQueue';
import { TenantStationsTable } from './TenantStationsTable';

/**
 * Console Super-Admin SaaS : supervision multi-tenant, validation des
 * paiements et pilotage des abonnements. Le chargement, les métriques
 * et les actions vivent ici ; la présentation est déléguée à AdminKpis,
 * PendingRequestsQueue et TenantStationsTable (Phase 8).
 */
export function AdminConsoleView({ onToast }: { onToast: (msg: string) => void }) {
  const { user, profile, isPlatformAdmin } = useAuth();
  const [stations, setStations] = useState<Station[]>([]);
  const [requests, setRequests] = useState<BillingRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [busyId, setBusyId] = useState('');

  const loadAll = async () => {
    if (!isPlatformAdmin) return;
    setLoading(true);
    try {
      const [st, rq] = await Promise.all([
        listAllStationsAdmin(),
        listAllBillingRequestsAdmin(),
      ]);
      setStations(st);
      setRequests(rq);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadAll();
  }, [isPlatformAdmin]);

  const metrics: AdminMetrics = useMemo(() => {
    const active = stations.filter((s) => s.subscriptionStatus === 'ACTIVE');
    const trialing = stations.filter((s) => s.subscriptionStatus === 'TRIALING');
    const suspended = stations.filter((s) => s.subscriptionStatus === 'SUSPENDED');
    const mrr = active.reduce((sum, s) => {
      const p = SAAS_PLANS[s.planId ?? 'FREE_TRIAL'];
      return sum + (s.billingCycle === 'YEARLY' ? p.yearlyMonthlyPriceXof : p.monthlyPriceXof);
    }, 0);
    const totalOrders = stations.reduce((sum, s) => sum + getMonthlyOrderCount(s), 0);
    const pendingReqs = requests.filter((r) => r.status === 'PENDING').length;
    return {
      total: stations.length,
      active: active.length,
      trialing: trialing.length,
      suspended: suspended.length,
      mrr,
      totalOrders,
      pendingReqs,
    };
  }, [stations, requests]);

  const filteredStations = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return stations;
    return stations.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        (s.city || '').toLowerCase().includes(q) ||
        (s.commune || '').toLowerCase().includes(q),
    );
  }, [stations, search]);

  if (!isPlatformAdmin) {
    return (
      <div className="p-8 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 text-center text-sm text-slate-500">
        Accès réservé à l’administrateur plateforme LavoFlow.
      </div>
    );
  }

  const handleApprove = async (req: BillingRequest) => {
    if (!user) return;
    setBusyId(req.id);
    try {
      const inv = await approveBillingRequestAtomic({
        request: req,
        adminUid: user.uid,
        adminName: profile?.displayName || 'Admin SaaS',
      });
      onToast(`Activé ! Facture ${inv} émise.`);
      await loadAll();
    } finally {
      setBusyId('');
    }
  };

  const handleReject = async (req: BillingRequest) => {
    if (!user) return;
    setBusyId(req.id);
    try {
      await rejectBillingRequest(req.id, user.uid, 'Référence non confirmée.');
      onToast('Demande refusée.');
      await loadAll();
    } finally {
      setBusyId('');
    }
  };

  const handleChangePlan = async (st: Station, planId: PlanId, cycle: BillingCycle) => {
    if (!user) return;
    setBusyId(st.id);
    try {
      await updateStationPlanAdmin({
        stationId: st.id,
        planId,
        billingCycle: cycle,
        adminUid: user.uid,
        adminName: profile?.displayName || 'Admin SaaS',
      });
      onToast(`${st.name} → ${SAAS_PLANS[planId].name}`);
      await loadAll();
    } finally {
      setBusyId('');
    }
  };

  const handleExtendTrial = async (st: Station) => {
    if (!user) return;
    setBusyId(st.id);
    try {
      await extendTrialAdmin(st, 14, user.uid, profile?.displayName || 'Admin SaaS');
      onToast(`Essai de ${st.name} prolongé de +14 jours.`);
      await loadAll();
    } finally {
      setBusyId('');
    }
  };

  const handleToggleSuspend = async (st: Station) => {
    if (!user) return;
    const status = st.subscriptionStatus ?? 'TRIALING';
    setBusyId(st.id);
    try {
      await toggleStationSuspendAdmin({
        stationId: st.id,
        suspend: status !== 'SUSPENDED',
        adminUid: user.uid,
        adminName: profile?.displayName || 'Admin SaaS',
      });
      onToast(status === 'SUSPENDED' ? `${st.name} réactivée.` : `${st.name} suspendue.`);
      await loadAll();
    } finally {
      setBusyId('');
    }
  };

  const pendingRequests = requests.filter((r) => r.status === 'PENDING');

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Shield className="w-5 h-5 text-sky-500" />
            <span>Console Super-Admin SaaS</span>
          </h2>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            Supervision multi-tenant, validation des paiements et pilotage des abonnements.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void loadAll()}
          className="min-h-[40px] px-4 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold inline-flex items-center gap-2 cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Actualiser</span>
        </button>
      </div>

      <AdminKpis metrics={metrics} />

      <PendingRequestsQueue
        requests={pendingRequests}
        busyId={busyId}
        onApprove={(req) => void handleApprove(req)}
        onReject={(req) => void handleReject(req)}
      />

      <TenantStationsTable
        stations={filteredStations}
        search={search}
        onSearchChange={setSearch}
        busyId={busyId}
        onChangePlan={(st, planId, cycle) => void handleChangePlan(st, planId, cycle)}
        onExtendTrial={(st) => void handleExtendTrial(st)}
        onToggleSuspend={(st) => void handleToggleSuspend(st)}
      />
    </div>
  );
}
