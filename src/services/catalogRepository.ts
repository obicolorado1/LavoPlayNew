/**
 * Baril de compatibilité (Phase 8) : l'API publique reste `./catalogRepository`,
 * l'implémentation est découpée par responsabilité dans `./catalog/`.
 */
export {
  saveVehicleCategory,
  saveServiceCategory,
  saveServiceItem,
  saveServicePackage,
} from './catalog/catalogItems';
export {
  saveBay,
  type UpdateBayStatusOptions,
  type UpdateBayStatusResult,
} from './catalog/catalogBays';
export { updateBayStatus } from './catalog/catalogBayStatus';
export { saveEmployee, updateEmployeeStatus } from './catalog/catalogEmployees';
export { resolveServicePrice } from './pricingService';
export type { ServiceCategory, VehicleCategory } from '../types/domain';
