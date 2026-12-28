/**
 * Baril de compatibilité (Phase 8) : l'API publique reste
 * `./financeRepository`, l'implémentation est découpée dans `./finance/`
 * (sessions de caisse, enregistrement de paiement).
 */
export {
  closeCashSession,
  getCashSessionBreakdown,
  openCashSession,
  type CashSessionBreakdown,
  type LegacyMethodBreakdown,
} from './finance/cashSessions';
export { recordPaymentAtomic, type RecordPaymentInput } from './finance/recordPayment';
