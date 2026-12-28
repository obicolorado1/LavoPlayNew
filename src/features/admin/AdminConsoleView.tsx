import { Check, RefreshCw, Search, Shield, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { formatDateTime, formatXof } from '../../lib/format';
import {
  getMonthlyOrderCount,
  SAAS_PLANS,
  SUBSCRIPTION_STATUS_META,
} from '../../lib/saasPlans';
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

  const metrics = useMemo(() => {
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

      {/* Global SaaS KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 lg:gap-4">
        <div className="p-4 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800">
          <p className="text-xs text-slate-500">MRR estimé</p>
          <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-sky-600 dark:text-sky-400">
            {formatXof(metrics.mrr)}
          </p>
        </div>
        <div className="p-4 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800">
          <p className="text-xs text-slate-500">Stations totales</p>
          <p className="mt-1 font-mono text-2xl font-bold tabular-nums">
            {metrics.total}
          </p>
          <p className="text-[11px] text-slate-500">
            {metrics.active} actives · {metrics.trialing} essai
          </p>
        </div>
        <div className="p-4 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800">
          <p className="text-xs text-slate-500">Tickets ce mois</p>
          <p className="mt-1 font-mono text-2xl font-bold tabular-nums">
            {metrics.totalOrders}
          </p>
        </div>
        <div className="p-4 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800">
          <p className="text-xs text-slate-500">Demandes en attente</p>
          <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-amber-500">
            {metrics.pendingReqs}
          </p>
        </div>
      </div>

      {/* Pending Billing Requests Queue */}
      <div className="p-5 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 space-y-3">
        <h3 className="font-display text-base font-semibold">
          Demandes d’abonnement à valider ({pendingRequests.length})
        </h3>
        {pendingRequests.length === 0 ? (
          <p className="text-xs text-slate-500">Aucune demande en attente.</p>
        ) : (
          <div className="divide-y divide-slate-200/80 dark:divide-slate-800 text-xs">
            {pendingRequests.map((req) => (
              <div key={req.id} className="py-3.5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-semibold text-sm text-slate-900 dark:text-white">
                    {req.stationName} → {SAAS_PLANS[req.targetPlanId].name} ({req.billingCycle})
                  </p>
                  <p className="text-slate-500">
                    {formatXof(req.amountXof)} · {req.paymentChannel} · Réf{' '}
                    <span className="font-mono">{req.paymentReference}</span> · {req.requestedByName}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={busyId === req.id}
                    onClick={() => void handleApprove(req)}
                    className="min-h-[36px] px-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Valider &amp; activer</span>
                  </button>
                  <button
                    type="button"
                    disabled={busyId === req.id}
                    onClick={() => void handleReject(req)}
                    className="min-h-[36px] px-3 rounded-lg border border-rose-500/40 text-rose-500 font-semibold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>Refuser</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* All Tenants Table */}
      <div className="p-5 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h3 className="font-display text-base font-semibold">
            Stations clientes ({filteredStations.length})
          </h3>
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Rechercher station ou ville…"
              className="w-full min-h-[38px] pl-9 pr-3 rounded-xl bg-slate-50 dark:bg-[#090D14] border border-slate-200 dark:border-slate-700 text-xs"
            />
          </div>
        </div>

        <div className="divide-y divide-slate-200/80 dark:divide-slate-800 text-xs">
          {filteredStations.map((st) => {
            const status = st.subscriptionStatus ?? 'TRIALING';
            const meta = SUBSCRIPTION_STATUS_META[status];
            return (
              <div key={st.id} className="py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <p className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                      {st.name}
                    </p>
                    <span className={`font-semibold ${meta.colorClass}`}>{meta.label}</span>
                  </div>
                  <p className="text-slate-500 mt-0.5">
                    {st.city || 'Abidjan'} · {st.commune || '—'} · Tickets mois :{' '}
                    <span className="font-mono tabular-nums">
                      {getMonthlyOrderCount(st)} / {st.maxOrdersPerMonth ?? 250}
                    </span>{' '}
                    · Créée le {formatDateTime(st.createdAtMs)}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <select
                    value={st.planId ?? 'FREE_TRIAL'}
                    disabled={busyId === st.id}
                    onChange={(e) =>
                      void handleChangePlan(
                        st,
                        e.target.value as PlanId,
                        st.billingCycle ?? 'MONTHLY',
                      )
                    }
                    className="min-h-[34px] px-2.5 rounded-lg bg-slate-50 dark:bg-[#090D14] border border-slate-200 dark:border-slate-700 text-xs"
                  >
                    <option value="FREE_TRIAL">Essai gratuit</option>
                    <option value="STARTER">Starter</option>
                    <option value="PRO">Pro</option>
                    <option value="ENTERPRISE">Entreprise</option>
                  </select>
                  <button
                    type="button"
                    disabled={busyId === st.id}
                    onClick={async () => {
                      if (!user) return;
                      setBusyId(st.id);
                      try {
                        await extendTrialAdmin(
                          st,
                          14,
                          user.uid,
                          profile?.displayName || 'Admin SaaS',
                        );
                        onToast(`Essai de ${st.name} prolongé de +14 jours.`);
                        await loadAll();
                      } finally {
                        setBusyId('');
                      }
                    }}
                    className="min-h-[34px] px-3 rounded-lg border border-slate-300 dark:border-slate-700 font-medium cursor-pointer"
                  >
                    +14j essai
                  </button>
                  <button
                    type="button"
                    disabled={busyId === st.id}
                    onClick={async () => {
                      if (!user) return;
                      setBusyId(st.id);
                      try {
                        await toggleStationSuspendAdmin({
                          stationId: st.id,
                          suspend: status !== 'SUSPENDED',
                          adminUid: user.uid,
                          adminName: profile?.displayName || 'Admin SaaS',
                        });
                        onToast(
                          status === 'SUSPENDED'
                            ? `${st.name} réactivée.`
                            : `${st.name} suspendue.`,
                        );
                        await loadAll();
                      } finally {
                        setBusyId('');
                      }
                    }}
                    className={`min-h-[34px] px-3 rounded-lg font-semibold border cursor-pointer ${
                      status === 'SUSPENDED'
                        ? 'border-emerald-500/40 text-emerald-500'
                        : 'border-rose-500/40 text-rose-500'
                    }`}
                  >
                    {status === 'SUSPENDED' ? 'Réactiver' : 'Suspendre'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
