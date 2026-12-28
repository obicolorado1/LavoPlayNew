import { Check } from 'lucide-react';
import { useState } from 'react';
import { formatXof } from '../../lib/format';
import { PLAN_ORDER, SAAS_PLANS } from '../../lib/saasPlans';
import type { BillingCycle } from '../../types/domain';

/** Tarification FCFA mensuel/annuel (bascule locale, boutons -> connexion). */
export function AuthPricing({ onSignIn }: { onSignIn: () => void }) {
  const [cycle, setCycle] = useState<BillingCycle>('MONTHLY');

  return (
    <section id="pricing" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24 space-y-10">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="max-w-xl">
          <p className="text-xs font-semibold uppercase tracking-widest text-sky-400">Tarification transparente</p>
          <h2 className="mt-2 font-display text-3xl sm:text-4xl font-bold text-white">
            Des forfaits pensés pour la Côte d’Ivoire
          </h2>
          <p className="mt-2 text-sm text-slate-400">
            Commencez avec 14 jours d’essai gratuit complet, sans engagement.
          </p>
        </div>
        <div className="inline-flex p-1 rounded-xl bg-[#0F1623] border border-slate-800 self-start">
          <button
            type="button"
            onClick={() => setCycle('MONTHLY')}
            className={`min-h-[38px] px-4 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
              cycle === 'MONTHLY' ? 'bg-sky-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            Mensuel
          </button>
          <button
            type="button"
            onClick={() => setCycle('YEARLY')}
            className={`min-h-[38px] px-4 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
              cycle === 'YEARLY' ? 'bg-sky-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            Annuel (-20%)
          </button>
        </div>
      </div>

      <div className="grid md:grid-cols-3 gap-5">
        {PLAN_ORDER.map((id) => {
          const plan = SAAS_PLANS[id];
          const monthlyShown = cycle === 'YEARLY' ? plan.yearlyMonthlyPriceXof : plan.monthlyPriceXof;
          return (
            <div
              key={id}
              className={`p-6 rounded-2xl border flex flex-col justify-between gap-6 ${
                plan.highlighted
                  ? 'bg-[#101B2D] border-sky-500/70'
                  : 'bg-[#0F1623] border-slate-800/90'
              }`}
            >
              <div className="space-y-4">
                <div>
                  <h3 className="font-display text-xl font-bold text-white">{plan.name}</h3>
                  <p className="mt-1 text-xs text-slate-400">{plan.tagline}</p>
                </div>
                <div>
                  <p className="font-mono text-3xl font-bold tabular-nums text-white">
                    {formatXof(monthlyShown)}
                  </p>
                  <p className="text-xs text-slate-400 mt-1">
                    {cycle === 'YEARLY'
                      ? `par mois · facturé ${formatXof(plan.yearlyTotalXof)} / an`
                      : 'par mois · sans engagement'}
                  </p>
                </div>
                <ul className="space-y-2.5 pt-2 border-t border-slate-800/80">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-start gap-2.5 text-sm text-slate-300">
                      <Check className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                type="button"
                onClick={() => void onSignIn()}
                className={`w-full min-h-[44px] rounded-xl text-sm font-semibold cursor-pointer transition-colors ${
                  plan.highlighted
                    ? 'bg-sky-600 hover:bg-sky-500 text-white'
                    : 'border border-slate-700 hover:border-slate-500 text-white'
                }`}
              >
                Démarrer l’essai gratuit
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
}
