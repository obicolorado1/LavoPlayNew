import type { PaymentStatus } from '../types/domain';

/**
 * Arithmétique d'encaissement partagée entre l'UI de caisse et la
 * transaction `recordPaymentAtomic` (Phase 7) : reste dû, statut de
 * paiement résultant, et garde-fous (montant ≤ reste dû, commande non
 * annulée). Fonctions pures, testées dans paymentMath.test.ts.
 */

export function remainingDueXof(totalXof: number, amountPaidXof: number): number {
  return Math.max(0, Math.round(totalXof) - Math.round(amountPaidXof));
}

export function paymentStatusAfter(
  totalXof: number,
  amountPaidXof: number,
  amountXof: number,
): PaymentStatus {
  const paid = Math.round(amountPaidXof) + Math.round(amountXof);
  if (paid >= Math.round(totalXof)) return 'PAID';
  return paid > 0 ? 'PARTIAL' : 'UNPAID';
}

/**
 * Renvoie un message d'erreur métier, ou null si le versement est acceptable.
 * Le paiement reste indépendant du statut opérationnel (§9.4), sauf
 * annulation : on n'encaisse jamais une commande annulée.
 */
export function validatePaymentAmount(input: {
  orderStatus: string;
  totalXof: number;
  amountPaidXof: number;
  amountXof: number;
}): string | null {
  if (input.orderStatus === 'CANCELLED') {
    return 'Commande annulée : encaissement impossible.';
  }
  if (input.amountXof <= 0) {
    return 'Le montant encaissé doit être supérieur à 0 FCFA.';
  }
  const remaining = remainingDueXof(input.totalXof, input.amountPaidXof);
  if (input.amountXof > remaining) {
    return `Le montant dépasse le reste dû (${remaining.toLocaleString('fr-FR')} FCFA).`;
  }
  return null;
}
