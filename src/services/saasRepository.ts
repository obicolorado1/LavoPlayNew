/**
 * Baril de compatibilité (Phase 8) : l'API publique reste `./saasRepository`,
 * l'implémentation est découpée par responsabilité dans `./saas/`.
 */
export { fetchUserStations, setActiveStationRemote, updateMemberRoleStatus } from './saas/saasAccess';
export { logAuditEvent } from './saas/saasAudit';
export {
  createInvitation,
  lookupInvitation,
  acceptInvitationAtomic,
  revokeInvitation,
  listStationInvitations,
} from './saas/saasInvitations';
export { createBillingRequest, listMyBillingRequests } from './saas/saasBilling';
export {
  listAllStationsAdmin,
  listAllBillingRequestsAdmin,
  approveBillingRequestAtomic,
  rejectBillingRequest,
  updateStationPlanAdmin,
  toggleStationSuspendAdmin,
  extendTrialAdmin,
} from './saas/saasAdmin';
