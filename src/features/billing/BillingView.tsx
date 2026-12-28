import { Check, FileText, Receipt } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { ModalSheet } from '../../components/ui/ModalSheet';
import { useAuth } from '../../context/AuthContext';
import { useStationData } from '../../context/StationDataContext';
import { exportToCsv } from '../../lib/csvExport';
import { formatDateTime, formatXof } from '../../lib/format';
import {
  getEffectiveLimits,
  getMonthlyOrderCount,
  getPlanPriceXof,
  getStationLockReason,
  getTrialDaysLeft,
  PLAN_ORDER,
  SAAS_PLANS,
  SUBSCRIPTION_STATUS_META,
} from '../../lib/saasPlans';
import { createBillingRequest, listMyBillingRequests } from '../../services/saasRepository';
import type { BillingCycle, BillingRequest, PlanId } from '../../types/domain';

const CHANNEL_LABEL: Record<BillingRequest['paymentChannel'], string> = {
  WAVE: 'Wave',
  ORANGE_MONEY: 'Orange Money',
  MTN_MOMO: 'MTN MoMo',
  CARD: 'Carte bancaire',
  BANK_TRANSFER: 'Virement bancaire',
};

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

export function BillingView({ onToast }: { onToast: (msg: string) => void }) {
  const { user, profile, userStations, activeStationId } = useAuth();
  const { station, bays, employees, members, invoices } = useStationData();
  const [cycle, setCycle] = useState<BillingCycle>(station?.billingCycle ?? 'MONTHLY');
  const [requests, setRequests] = useState<BillingRequest[]>([]);
  const [selectedPlan, setSelectedPlan] = useState<Exclude<PlanId, 'FREE_TRIAL'> | null>(null);
  const [channel, setChannel] = useState<BillingRequest['paymentChannel']>('WAVE');
  const [refInput, setRefInput] = useState('');
  const [phoneInput, setPhoneInput] = useState(station?.phone || '+225 ');
  const [submitting, setSubmitting] = useState(false);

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

  const limits = getEffectiveLimits(station);
  const status = station?.subscriptionStatus ?? 'TRIALING';
  const lockReason = getStationLockReason(station);
  const statusMeta = SUBSCRIPTION_STATUS_META[status];
  const trialDays = getTrialDaysLeft(station);
  const usedOrders = getMonthlyOrderCount(station);
  const ownedStationCount = userStations.filter((st) => st.ownerId === user?.uid).length;

  const handleRequestSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedPlan || !activeStationId || !station || !user || !refInput.trim()) return;
    setSubmitting(true);
    try {
      await createBillingRequest({
        stationId: activeStationId,
        stationName: station.name,
        userId: user.uid,
        userName: profile?.displayName || 'Propriétaire',
        userEmail: user.email || '',
        targetPlanId: selectedPlan,
        billingCycle: cycle,
        paymentChannel: channel,
        paymentReference: refInput,
        contactPhone: phoneInput,
      });
      onToast('Demande d’activation transmise pour validation.');
      setSelectedPlan(null);
      setRefInput('');
      await loadRequests();
    } finally {
      setSubmitting(false);
    }
  };

  const handleExportInvoices = () => {
    exportToCsv(
      `factures_${station?.name || 'lavoflow'}.csv`,
      ['Numéro', 'Plan', 'Cycle', 'Montant FCFA', 'Canal', 'Référence', 'Statut', 'Émise le'],
      invoices.map((i) => [
        i.invoiceNumber,
        i.planId,
        i.billingCycle,
        i.amountXof,
        i.paymentChannel,
        i.paymentReference,
        i.status,
        formatDateTime(i.issuedAtMs),
      ]),
    );
  };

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

      {/* Current Plan & Usage Meters */}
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

      {/* Pricing Grid */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            Choisir ou renouveler un forfait
          </h3>
          <div className="inline-flex p-1 rounded-xl bg-slate-200/80 dark:bg-[#111827] border border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setCycle('MONTHLY')}
              className={`min-h-[34px] px-3.5 rounded-lg text-xs font-semibold cursor-pointer ${
                cycle === 'MONTHLY' ? 'bg-slate-900 dark:bg-sky-600 text-white' : 'text-slate-500'
              }`}
            >
              Mensuel
            </button>
            <button
              type="button"
              onClick={() => setCycle('YEARLY')}
              className={`min-h-[34px] px-3.5 rounded-lg text-xs font-semibold cursor-pointer ${
                cycle === 'YEARLY' ? 'bg-slate-900 dark:bg-sky-600 text-white' : 'text-slate-500'
              }`}
            >
              Annuel (-20%)
            </button>
          </div>
        </div>

        <div className="grid md:grid-cols-3 gap-4">
          {PLAN_ORDER.map((id) => {
            const plan = SAAS_PLANS[id];
            const isCurrent = station?.planId === id && status === 'ACTIVE';
            const shown = cycle === 'YEARLY' ? plan.yearlyMonthlyPriceXof : plan.monthlyPriceXof;
            return (
              <div
                key={id}
                className={`p-5 rounded-2xl border flex flex-col justify-between gap-5 ${
                  plan.highlighted
                    ? 'bg-white dark:bg-[#101B2D] border-sky-500/70'
                    : 'bg-white dark:bg-[#111827] border-slate-200 dark:border-slate-800'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="font-display text-lg font-bold">{plan.name}</h4>
                    {isCurrent && (
                      <span className="text-xs font-semibold text-emerald-500">Actuel</span>
                    )}
                  </div>
                  <div>
                    <p className="font-mono text-2xl font-bold tabular-nums">
                      {formatXof(shown)}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {cycle === 'YEARLY'
                        ? `par mois · total ${formatXof(plan.yearlyTotalXof)} / an`
                        : 'par mois'}
                    </p>
                  </div>
                  <ul className="space-y-2 pt-2 border-t border-slate-200/80 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300">
                    {plan.features.map((f) => (
                      <li key={f} className="flex items-start gap-2">
                        <Check className="w-3.5 h-3.5 text-sky-500 shrink-0 mt-0.5" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedPlan(id as Exclude<PlanId, 'FREE_TRIAL'>)}
                  className={`w-full min-h-[42px] rounded-xl text-xs font-semibold cursor-pointer ${
                    plan.highlighted
                      ? 'bg-sky-600 hover:bg-sky-500 text-white'
                      : 'border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  {isCurrent ? 'Renouveler ce plan' : `Passer à ${plan.name}`}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Pending / Past Upgrade Requests */}
      {requests.length > 0 && (
        <div className="p-5 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 space-y-3">
          <h3 className="font-display text-base font-semibold flex items-center gap-2">
            <Receipt className="w-4 h-4 text-sky-500" />
            <span>Demandes d’activation récentes</span>
          </h3>
          <div className="divide-y divide-slate-200/80 dark:divide-slate-800 text-xs">
            {requests.map((r) => (
              <div key={r.id} className="py-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="font-semibold text-slate-900 dark:text-white">
                    {SAAS_PLANS[r.targetPlanId].name} ({r.billingCycle === 'YEARLY' ? 'Annuel' : 'Mensuel'}) ·{' '}
                    <span className="font-mono tabular-nums">{formatXof(r.amountXof)}</span>
                  </p>
                  <p className="text-slate-500">
                    {CHANNEL_LABEL[r.paymentChannel]} · Réf {r.paymentReference} · {formatDateTime(r.createdAtMs)}
                  </p>
                  {r.adminNote && <p className="mt-0.5 text-slate-400 italic">{r.adminNote}</p>}
                </div>
                <span
                  className={`font-semibold ${
                    r.status === 'APPROVED'
                      ? 'text-emerald-500'
                      : r.status === 'REJECTED'
                        ? 'text-rose-500'
                        : 'text-amber-500'
                  }`}
                >
                  {r.status === 'APPROVED'
                    ? 'Activé'
                    : r.status === 'REJECTED'
                      ? 'Refusé'
                      : 'En vérification'}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Invoices History */}
      <div className="p-5 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h3 className="font-display text-base font-semibold flex items-center gap-2">
            <FileText className="w-4 h-4 text-sky-500" />
            <span>Historique des factures</span>
          </h3>
          {invoices.length > 0 && (
            <button
              type="button"
              onClick={handleExportInvoices}
              className="text-xs font-semibold text-sky-600 dark:text-sky-400 hover:underline cursor-pointer"
            >
              Exporter CSV
            </button>
          )}
        </div>
        {invoices.length === 0 ? (
          <p className="text-xs text-slate-500">Aucune facture émise pour le moment.</p>
        ) : (
          <div className="divide-y divide-slate-200/80 dark:divide-slate-800 text-xs">
            {invoices.map((inv) => (
              <div key={inv.id} className="py-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="font-mono font-semibold text-slate-900 dark:text-white">
                    {inv.invoiceNumber}
                  </p>
                  <p className="text-slate-500">
                    {SAAS_PLANS[inv.planId]?.name} · {formatDateTime(inv.issuedAtMs)}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-mono font-semibold tabular-nums">{formatXof(inv.amountXof)}</p>
                  <p className="text-emerald-500 font-medium">Payée</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Upgrade Request Modal */}
      <ModalSheet
        open={selectedPlan !== null}
        onClose={() => setSelectedPlan(null)}
        title={selectedPlan ? `Activer ${SAAS_PLANS[selectedPlan].name}` : ''}
      >
        {selectedPlan && (
          <form onSubmit={(e) => void handleRequestSubmit(e)} className="space-y-4">
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#090D14] border border-slate-200 dark:border-slate-800 text-xs space-y-1">
              <p className="font-semibold text-slate-900 dark:text-white">
                Montant à régler :{' '}
                <span className="font-mono tabular-nums text-sky-600 dark:text-sky-400">
                  {formatXof(getPlanPriceXof(selectedPlan, cycle))}
                </span>
              </p>
              <p className="text-slate-500 leading-relaxed">
                Effectuez votre transfert puis saisissez la référence de transaction. L’activation
                et la facture numérotée sont validées par l’administrateur LavoFlow.
              </p>
            </div>

            <label className="block">
              <span className="text-xs font-medium text-slate-500">Moyen de paiement</span>
              <select
                value={channel}
                onChange={(e) => setChannel(e.target.value as BillingRequest['paymentChannel'])}
                className="mt-1 w-full min-h-[42px] px-3 rounded-xl bg-slate-50 dark:bg-[#090D14] border border-slate-200 dark:border-slate-700 text-sm"
              >
                <option value="WAVE">Wave Côte d’Ivoire</option>
                <option value="ORANGE_MONEY">Orange Money</option>
                <option value="MTN_MOMO">MTN MoMo</option>
                <option value="BANK_TRANSFER">Virement bancaire</option>
                <option value="CARD">Lien carte bancaire</option>
              </select>
            </label>

            <label className="block">
              <span className="text-xs font-medium text-slate-500">Référence / ID transaction</span>
              <input
                type="text"
                required
                minLength={3}
                value={refInput}
                onChange={(e) => setRefInput(e.target.value)}
                placeholder="Ex : WAV-8841293"
                className="mt-1 w-full min-h-[42px] px-3 rounded-xl bg-slate-50 dark:bg-[#090D14] border border-slate-200 dark:border-slate-700 text-sm font-mono"
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-slate-500">Téléphone de contact</span>
              <input
                type="tel"
                value={phoneInput}
                onChange={(e) => setPhoneInput(e.target.value)}
                className="mt-1 w-full min-h-[42px] px-3 rounded-xl bg-slate-50 dark:bg-[#090D14] border border-slate-200 dark:border-slate-700 text-sm"
              />
            </label>

            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-[44px] rounded-xl bg-sky-600 hover:bg-sky-500 disabled:opacity-60 text-white text-sm font-semibold cursor-pointer"
            >
              {submitting ? 'Transmission…' : 'Envoyer la demande d’activation'}
            </button>
          </form>
        )}
      </ModalSheet>
    </div>
  );
}
