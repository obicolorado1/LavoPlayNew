import { useAuth } from '../../context/AuthContext';
import { useStationData } from '../../context/StationDataContext';
import { formatDateTime } from '../../lib/format';
import {
  getEffectiveLimits,
  getMonthlyOrderCount,
  getStationLockReason,
  getTrialDaysLeft,
  SUBSCRIPTION_STATUS_META,
} from '../../lib/saasPlans';

function UsageMeter({ label, used, max }: { label: string; used: number; max: number }) {
  const pct = max > 0 ? Math.min(100, Math.round((used / max) * 100)) : 0;
  const barClass =
    pct >= 95 ? 'bg-rose-500' : pct >= 80 ? 'bg-amber-500' : 'bg-sky-500';
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs">
        <span className="text-slate-500 dark:text-slate-400">{label}</span>
        <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
          {used} / {max}
        </span>
      </div>
      <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
        <div className={`h-full rounded-full transition-all ${barClass}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

/** Forfait actuel, statut d'essai/abonnement et jauges de quotas. */
export function CurrentPlanCard() {
  const { user, userStations } = useAuth();
  const { station, bays, employees, members } = useStationData();

  const limits = getEffectiveLimits(station);
  const status = station?.subscriptionStatus ?? 'TRIALING';
  const lockReason = getStationLockReason(station);
  const statusMeta = SUBSCRIPTION_STATUS_META[status];
  const trialDays = getTrialDaysLeft(station);
  const usedOrders = getMonthlyOrderCount(station);
  const ownedStationCount = userStations.filter((st) => st.ownerId === user?.uid).length;

  return (
    <div className="p-5 lg:p-6 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200/80 dark:border-slate-800 pb-4">
        <div>
          <p className="text-xs text-slate-500">Forfait actuel</p>
          <h3 className="font-display text-xl font-bold text-slate-900 dark:text-white">
            {limits.planName}
          </h3>
          <p
            className={`mt-1 text-xs ${
              lockReason ? 'text-rose-600 dark:text-rose-400 font-medium' : 'text-slate-500'
            }`}
          >
            {lockReason === 'TRIAL_EXPIRED'
              ? `Essai expiré le ${formatDateTime(station?.trialEndsAtMs)}`
              : lockReason === 'SUBSCRIPTION_EXPIRED'
                ? `Abonnement expiré le ${formatDateTime(station?.currentPeriodEndMs)}`
                : status === 'TRIALING'
                  ? `${trialDays} jour(s) d’essai restant(s)`
                  : station?.currentPeriodEndMs
                    ? `Échéance : ${formatDateTime(station.currentPeriodEndMs)}`
                    : 'Facturation mensuelle'}
          </p>
        </div>
        <span
          className={`text-sm font-semibold ${
            lockReason ? 'text-rose-600 dark:text-rose-400' : statusMeta.colorClass
          }`}
        >
          {lockReason === 'TRIAL_EXPIRED'
            ? 'Essai expiré'
            : lockReason === 'SUBSCRIPTION_EXPIRED'
              ? 'Expiré'
              : statusMeta.label}
        </span>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-5">
        <UsageMeter label="Stations détenues" used={ownedStationCount} max={limits.maxStations} />
        <UsageMeter label="Tickets ce mois" used={usedOrders} max={limits.maxOrdersPerMonth} />
        <UsageMeter label="Baies actives" used={bays.filter((b) => b.isActive).length} max={limits.maxBays} />
        <UsageMeter label="Laveurs actifs" used={employees.filter((e) => e.isActive).length} max={limits.maxEmployees} />
        <UsageMeter label="Comptes collaborateurs" used={members.filter((m) => m.status === 'ACTIVE').length} max={limits.maxMembers} />
      </div>
    </div>
  );
}
