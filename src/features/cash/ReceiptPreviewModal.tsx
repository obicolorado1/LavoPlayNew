import { Printer } from 'lucide-react';
import { ModalSheet } from '../../components/ui/ModalSheet';
import { formatDateTime, formatXof } from '../../lib/format';
import { PAYMENT_METHOD_LABEL } from '../../services/washWorkflowService';
import type { Payment } from '../../types/domain';

interface ReceiptPreviewModalProps {
  payment: Payment | null;
  stationName: string | undefined;
  stationPlace: string | undefined;
  stationPhone: string | undefined;
  receiptFooter: string | undefined;
  onClose: () => void;
}

/** Aperçu imprimable d'un reçu émis. */
export function ReceiptPreviewModal({
  payment,
  stationName,
  stationPlace,
  stationPhone,
  receiptFooter,
  onClose,
}: ReceiptPreviewModalProps) {
  return (
  <ModalSheet
    open={!!payment}
    onClose={onClose}
    title={payment ? `Reçu ${payment.receiptNumber}` : ''}
  >
    {payment && (
      <div className="space-y-4 font-mono text-xs text-slate-800 dark:text-slate-200">
        <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#090D14] border border-slate-200 dark:border-slate-800 space-y-2">
          <p className="text-center font-display text-base font-bold text-slate-900 dark:text-white">
            {stationName}
          </p>
          <p className="text-center text-slate-500">
            {stationPlace} {stationPhone ? `· ${stationPhone}` : ''}
          </p>
          <div className="border-t border-dashed border-slate-300 dark:border-slate-700 pt-2 space-y-1">
            <div className="flex justify-between"><span>Reçu</span><span>{payment.receiptNumber}</span></div>
            <div className="flex justify-between"><span>Ticket</span><span>{payment.ticketNumber}</span></div>
            <div className="flex justify-between"><span>Date</span><span>{formatDateTime(payment.paidAtMs)}</span></div>
            <div className="flex justify-between"><span>Mode</span><span>{PAYMENT_METHOD_LABEL[payment.paymentMethod]}</span></div>
            <div className="flex justify-between font-bold text-sm pt-2 border-t border-dashed border-slate-300 dark:border-slate-700">
              <span>Montant payé</span>
              <span>{formatXof(payment.amountXof)}</span>
            </div>
          </div>
          <p className="text-center text-[11px] text-slate-500 pt-2">
            {receiptFooter || 'Merci pour votre confiance !'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => window.print()}
          className="w-full min-h-[42px] rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 font-sans text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
        >
          <Printer className="w-4 h-4" />
          <span>Imprimer le reçu</span>
        </button>
      </div>
    )}
  </ModalSheet>
  );
}
