import { useMemo } from 'react';
import type { CashSessionBreakdown } from '../../services/financeRepository';
import { PAYMENT_METHOD_LABEL } from '../../services/washWorkflowService';
import type { CashSession, Payment, PaymentMethod } from '../../types/domain';
import type { MethodTotal } from './MethodBreakdown';

/**
 * Dérivations de la vue Caisse (Phase 8) : paiements du jour, portée
 * effective du détail (session courante ou journée) et totaux par
 * moyen de paiement. Logique inchangée, isolée ici pour tests et
 * lisibilité de la vue.
 */
export function useCashBreakdown(
  activeCashSession: CashSession | null,
  activeBreakdown: CashSessionBreakdown | null,
  payments: Payment[],
  breakdownScope: 'session' | 'today',
) {
  const todayPayments = useMemo(() => {
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    const startMs = startOfToday.getTime();
    return payments.filter((p) => p.paidAtMs >= startMs);
  }, [payments]);

  const effectiveScope: 'session' | 'today' = activeCashSession ? breakdownScope : 'today';

  const methodTotals: MethodTotal[] = useMemo(
    () =>
      (['CASH', 'MOBILE_MONEY', 'CARD'] as PaymentMethod[]).map((method) => {
        let amount = 0;
        if (effectiveScope === 'session' && activeBreakdown) {
          if (method === 'CASH') amount = activeBreakdown.cashXof;
          else if (method === 'MOBILE_MONEY') amount = activeBreakdown.mobileMoneyXof;
          else amount = activeBreakdown.cardXof;
        } else {
          amount = todayPayments
            .filter((p) => p.paymentMethod === method)
            .reduce((sum, p) => sum + p.amountXof, 0);
        }
        return {
          method,
          label: PAYMENT_METHOD_LABEL[method],
          isPhysicalCash: method === 'CASH',
          amount,
        };
      }),
    [effectiveScope, activeBreakdown, todayPayments],
  );

  const breakdownTotalXof = methodTotals.reduce((sum, m) => sum + m.amount, 0);
  const breakdownCashXof = methodTotals.find((m) => m.method === 'CASH')?.amount ?? 0;
  const breakdownNonCashXof = breakdownTotalXof - breakdownCashXof;

  return { todayPayments, effectiveScope, methodTotals, breakdownTotalXof, breakdownNonCashXof };
}
