import { describe, expect, it } from 'vitest';
import { paymentStatusAfter, remainingDueXof, validatePaymentAmount } from './paymentMath';

describe('reste dû et statut de paiement (§9.4/§13.8)', () => {
  it('calcule le reste dû sans jamais passer négatif', () => {
    expect(remainingDueXof(5000, 2000)).toBe(3000);
    expect(remainingDueXof(5000, 5000)).toBe(0);
    expect(remainingDueXof(5000, 6000)).toBe(0);
  });

  it('produit UNPAID / PARTIAL / PAID selon le cumul versé', () => {
    expect(paymentStatusAfter(5000, 0, 0)).toBe('UNPAID');
    expect(paymentStatusAfter(5000, 0, 2000)).toBe('PARTIAL');
    expect(paymentStatusAfter(5000, 2000, 3000)).toBe('PAID');
    expect(paymentStatusAfter(5000, 2000, 2999)).toBe('PARTIAL');
  });
});

describe('garde-fous d’encaissement (Phase 7)', () => {
  const base = { orderStatus: 'QUEUED', totalXof: 5000, amountPaidXof: 2000, amountXof: 1000 };

  it('accepte un versement partiel puis le solde exact', () => {
    expect(validatePaymentAmount(base)).toBeNull();
    expect(validatePaymentAmount({ ...base, amountXof: 3000 })).toBeNull();
  });

  it('refuse un montant supérieur au reste dû', () => {
    const err = validatePaymentAmount({ ...base, amountXof: 3001 });
    expect(err).toMatch(/dépasse le reste dû/);
  });

  it('refuse un montant nul ou négatif', () => {
    expect(validatePaymentAmount({ ...base, amountXof: 0 })).toMatch(/supérieur à 0/);
    expect(validatePaymentAmount({ ...base, amountXof: -500 })).toMatch(/supérieur à 0/);
  });

  it('refuse d’encaisser une commande annulée', () => {
    const err = validatePaymentAmount({ ...base, orderStatus: 'CANCELLED' });
    expect(err).toMatch(/annulée/);
  });
});
