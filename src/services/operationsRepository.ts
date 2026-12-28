/**
 * Baril de compatibilité : l'API publique reste `./operationsRepository`
 * (aucun site d'import à modifier), l'implémentation est découpée par
 * responsabilité dans `./operations/` (Phase 8).
 */
export { createWashOrderAtomic, type CreateWashOrderInput } from './operations/createWashOrder';
export { assignOrderResourcesAtomic } from './operations/assignResources';
export { reassignOrderResourcesAtomic } from './operations/reassignResources';
export { transitionWashOrderAtomic } from './operations/transitionOrder';
export { updateOrderPriority, swapQueueOrder, updateOrderNotes } from './operations/orderUpdates';
export type { AssignResourcesInput } from './operations/operationsShared';
