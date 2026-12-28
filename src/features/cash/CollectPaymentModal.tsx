import { ModalSheet } from '../../components/ui/ModalSheet';
import { PAYMENT_METHOD_LABEL } from '../../services/washWorkflowService';
import type { PaymentMethod, WashOrder } from '../../types/domain';

interface CollectPaymentModalProps {
  order: WashOrder | null;
  amount: number;
  onAmountChange: (value: number) => void;
  method: PaymentMethod;
  onMethodChange: (method: PaymentMethod) => void;
  reference: string;
  onReferenceChange: (value: string) => void;
  busy: boolean;
  onClose: () => void;
  onCollect: () => void;
}

/** Modale d'encaissement d'un dossier (montant plafonné au reste dû, mode, référence). */
export function CollectPaymentModal({
  order,
  amount: payAmount,
  onAmountChange,
  method: payMethod,
  onMethodChange,
  reference: payRef,
  onReferenceChange,
  busy,
  onClose,
  onCollect,
}: CollectPaymentModalProps) {
  return (
  <ModalSheet
    open={!!order}
    onClose={onClose}
    title={order ? `Encaisser ${order.ticketNumber}` : ''}
    subtitle={order?.vehicleLabel}
  >
    {order && (
      <div className="space-y-4">
        <label className="block">
          <span className="text-xs font-medium text-slate-500">Montant reçu (FCFA)</span>
          <input
            type="number"
            min={100}
            max={Math.max(0, order.totalXof - order.amountPaidXof)}
            value={payAmount}
            onChange={(e) => onAmountChange(Number(e.target.value) || 0)}
            className="mt-1 w-full min-h-[44px] px-3.5 rounded-xl bg-slate-50 dark:bg-[#090D14] border border-slate-200 dark:border-slate-700 text-base font-mono tabular-nums"
          />
        </label>
        <div className="grid grid-cols-3 gap-2">
          {(['CASH', 'MOBILE_MONEY', 'CARD'] as PaymentMethod[]).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => onMethodChange(m)}
              className={`min-h-[42px] rounded-xl border text-xs font-medium cursor-pointer ${
                payMethod === m
                  ? 'border-sky-500 bg-sky-500/10 text-sky-600 dark:text-sky-300'
                  : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
              }`}
            >
              {PAYMENT_METHOD_LABEL[m]}
            </button>
          ))}
        </div>
        {payMethod !== 'CASH' && (
          <input
            type="text"
            value={payRef}
            onChange={(e) => onReferenceChange(e.target.value)}
            placeholder="Référence transaction (Wave, Orange Money…)"
            className="w-full min-h-[42px] px-3.5 rounded-xl bg-slate-50 dark:bg-[#090D14] border border-slate-200 dark:border-slate-700 text-sm"
          />
        )}
        <button
          type="button"
          disabled={busy || payAmount <= 0}
          onClick={() => void onCollect()}
          className="w-full min-h-[46px] rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold cursor-pointer"
        >
          Valider et émettre le reçu
        </button>
      </div>
    )}
  </ModalSheet>
  );
}
