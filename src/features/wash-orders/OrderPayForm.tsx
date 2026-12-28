import { PAYMENT_METHOD_LABEL } from '../../services/washWorkflowService';
import type { PaymentMethod } from '../../types/domain';

interface OrderPayFormProps {
  remainingDue: number;
  busy: boolean;
  payAmount: number;
  onPayAmountChange: (value: number) => void;
  payMethod: PaymentMethod;
  onPayMethodChange: (method: PaymentMethod) => void;
  onPay: () => void;
}

/** Formulaire d'encaissement intégré à la modale de détail. */
export function OrderPayForm({
  remainingDue,
  busy,
  payAmount,
  onPayAmountChange,
  payMethod,
  onPayMethodChange,
  onPay,
}: OrderPayFormProps) {
  return (
      <div className="p-4 rounded-xl bg-emerald-500/8 border border-emerald-500/30 space-y-3">
        <div className="grid sm:grid-cols-2 gap-3">
          <label className="block">
            <span className="text-xs text-slate-600 dark:text-slate-300">Montant (FCFA)</span>
            <input
              type="number"
              min={100}
              max={remainingDue}
              value={payAmount}
              onChange={(e) => onPayAmountChange(Number(e.target.value) || 0)}
              className="mt-1 w-full min-h-[42px] px-3 rounded-xl bg-white dark:bg-[#090D14] border border-slate-300 dark:border-slate-700 text-sm font-mono tabular-nums"
            />
          </label>
          <label className="block">
            <span className="text-xs text-slate-600 dark:text-slate-300">Mode</span>
            <select
              value={payMethod}
              onChange={(e) => onPayMethodChange(e.target.value as PaymentMethod)}
              className="mt-1 w-full min-h-[42px] px-3 rounded-xl bg-white dark:bg-[#090D14] border border-slate-300 dark:border-slate-700 text-sm"
            >
              {(['CASH', 'MOBILE_MONEY', 'CARD'] as PaymentMethod[]).map((m) => (
                <option key={m} value={m}>
                  {PAYMENT_METHOD_LABEL[m]}
                </option>
              ))}
            </select>
          </label>
        </div>
        <button
          type="button"
          disabled={busy || payAmount <= 0}
          onClick={() => void onPay()}
          className="w-full min-h-[42px] rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold cursor-pointer"
        >
          Confirmer l’encaissement
        </button>
      </div>
  );
}
