import { useState, type FormEvent } from 'react';
import { ModalSheet } from '../../components/ui/ModalSheet';
import { useAuth } from '../../context/AuthContext';
import { useStationData } from '../../context/StationDataContext';
import { formatXof } from '../../lib/format';
import { getPlanPriceXof, SAAS_PLANS } from '../../lib/saasPlans';
import { createBillingRequest } from '../../services/saasRepository';
import type { BillingCycle, BillingRequest, PlanId } from '../../types/domain';

type PaidPlanId = Exclude<PlanId, 'FREE_TRIAL'>;

interface UpgradeRequestModalProps {
  plan: PaidPlanId | null;
  cycle: BillingCycle;
  onClose: () => void;
  onSubmitted: () => void;
}

/** Demande d'activation d'un forfait (transfert + référence de transaction). */
export function UpgradeRequestModal({ plan, cycle, onClose, onSubmitted }: UpgradeRequestModalProps) {
  const { user, profile, activeStationId } = useAuth();
  const { station } = useStationData();
  const [channel, setChannel] = useState<BillingRequest['paymentChannel']>('WAVE');
  const [refInput, setRefInput] = useState('');
  const [phoneInput, setPhoneInput] = useState(station?.phone || '+225 ');
  const [submitting, setSubmitting] = useState(false);

  const handleRequestSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!plan || !activeStationId || !station || !user || !refInput.trim()) return;
    setSubmitting(true);
    try {
      await createBillingRequest({
        stationId: activeStationId,
        stationName: station.name,
        userId: user.uid,
        userName: profile?.displayName || 'Propriétaire',
        userEmail: user.email || '',
        targetPlanId: plan,
        billingCycle: cycle,
        paymentChannel: channel,
        paymentReference: refInput,
        contactPhone: phoneInput,
      });
      onSubmitted();
      setRefInput('');
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ModalSheet
      open={plan !== null}
      onClose={onClose}
      title={plan ? `Activer ${SAAS_PLANS[plan].name}` : ''}
    >
      {plan && (
        <form onSubmit={(e) => void handleRequestSubmit(e)} className="space-y-4">
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#090D14] border border-slate-200 dark:border-slate-800 text-xs space-y-1">
            <p className="font-semibold text-slate-900 dark:text-white">
              Montant à régler :{' '}
              <span className="font-mono tabular-nums text-sky-600 dark:text-sky-400">
                {formatXof(getPlanPriceXof(plan, cycle))}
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
  );
}
