import { Check } from 'lucide-react';
import { formatXof } from '../../lib/format';
import { PLAN_ORDER, SAAS_PLANS } from '../../lib/saasPlans';
import type { BillingCycle, PlanId } from '../../types/domain';

interface BillingPlansGridProps {
  cycle: BillingCycle;
  onCycleChange: (cycle: BillingCycle) => void;
  currentPlanId: PlanId | undefined;
  status: string;
  onSelectPlan: (plan: Exclude<PlanId, 'FREE_TRIAL'>) => void;
}

/** Grille tarifaire mensuel/annuel avec sélection du forfait. */
export function BillingPlansGrid({
  cycle,
  onCycleChange,
  currentPlanId,
  status,
  onSelectPlan,
}: BillingPlansGridProps) {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
          Choisir ou renouveler un forfait
        </h3>
        <div className="inline-flex p-1 rounded-xl bg-slate-200/80 dark:bg-[#111827] border border-slate-200 dark:border-slate-800">
          <button
            type="button"
            onClick={() => onCycleChange('MONTHLY')}
            className={`min-h-[34px] px-3.5 rounded-lg text-xs font-semibold cursor-pointer ${
              cycle === 'MONTHLY' ? 'bg-slate-900 dark:bg-sky-600 text-white' : 'text-slate-500'
            }`}
          >
            Mensuel
          </button>
          <button
            type="button"
            onClick={() => onCycleChange('YEARLY')}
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
          const isCurrent = currentPlanId === id && status === 'ACTIVE';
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
                onClick={() => onSelectPlan(id as Exclude<PlanId, 'FREE_TRIAL'>)}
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
  );
}
