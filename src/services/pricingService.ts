import type {
  OrderServiceSnapshot,
  ServiceCategory,
  ServiceItem,
  ServicePackage,
} from '../types/domain';

/**
 * Tarification et compatibilité prestation ↔ catégorie de véhicule (§4.4/§4.6).
 * Fonctions pures partagées par le wizard de création et les tests ;
 * résolution de prix historiquement hébergée dans catalogRepository,
 * déplacée ici pour être testable sans Firestore (PricingService du §11).
 */

/** Prix applicable : tarif par catégorie si défini, sinon prix de base. */
export function resolveServicePrice(service: ServiceItem, vehicleCategoryId: string): number {
  const map = service.pricesByCategory;
  if (map && typeof map[vehicleCategoryId] === 'number' && map[vehicleCategoryId] >= 0) {
    return Math.round(map[vehicleCategoryId]);
  }
  return Math.round(service.basePriceXof);
}

/**
 * Compatibilité d'une prestation avec une catégorie de véhicule.
 * Liste vide ou absente = compatible avec toutes les catégories
 * (sémantique historique des listes de compatibilité du projet).
 */
export function isServiceCompatibleWithVehicleCategory(
  compatibleVehicleCategoryIds: string[] | undefined,
  vehicleCategoryId: string,
): boolean {
  if (!compatibleVehicleCategoryIds || compatibleVehicleCategoryIds.length === 0) return true;
  return compatibleVehicleCategoryIds.includes(vehicleCategoryId);
}

/**
 * Un forfait est compatible si toutes ses prestations connues le sont
 * (les prestations introuvables/inactives sont ignorées par le wizard).
 */
export function isPackageCompatibleWithVehicleCategory(
  pkg: Pick<ServicePackage, 'serviceIds'>,
  services: ServiceItem[],
  vehicleCategoryId: string,
): boolean {
  return pkg.serviceIds
    .map((sid) => services.find((s) => s.id === sid))
    .filter((s): s is ServiceItem => Boolean(s))
    .every((s) => isServiceCompatibleWithVehicleCategory(s.compatibleVehicleCategoryIds, vehicleCategoryId));
}

export interface BuildSnapshotsInput {
  /** Prestations choisies par l'utilisateur (déjà filtrées actives). */
  selectedServices: ServiceItem[];
  serviceCategories: ServiceCategory[];
  vehicleCategoryId: string;
  /** Clés `${serviceId}:${optionId}` des options choisies. */
  selectedOptionKeys: string[];
}

/**
 * Construit les lignes snapshot de la commande (§4.6) : prix, durée,
 * options et compatibilités figés au moment de la commande.
 * Les prestations incompatibles avec la catégorie de véhicule sont
 * exclues (défense en profondeur : l'UI les désactive déjà).
 */
export function buildOrderSnapshots(input: BuildSnapshotsInput): OrderServiceSnapshot[] {
  const { selectedServices, serviceCategories, vehicleCategoryId, selectedOptionKeys } = input;
  return selectedServices
    .filter((srv) =>
      isServiceCompatibleWithVehicleCategory(srv.compatibleVehicleCategoryIds, vehicleCategoryId),
    )
    .map((srv) => {
      const cat = serviceCategories.find((c) => c.id === srv.categoryId);
      const unitPrice = resolveServicePrice(srv, vehicleCategoryId);
      const chosenOpts = (srv.options ?? []).filter((o) =>
        selectedOptionKeys.includes(`${srv.id}:${o.id}`),
      );
      const optsPrice = chosenOpts.reduce((sum, o) => sum + o.additionalPriceXof, 0);
      const optsDur = chosenOpts.reduce((sum, o) => sum + o.additionalDurationMinutes, 0);
      return {
        serviceId: srv.id,
        categoryId: srv.categoryId,
        serviceName: srv.name,
        categoryName: cat?.name || 'Service',
        unitPriceXof: unitPrice,
        durationMinutes: srv.estimatedDurationMinutes + optsDur,
        requiredTeamSizeMin: srv.requiredTeamSizeMin,
        requiredTeamSizeMax: srv.requiredTeamSizeMax,
        compatibleVehicleCategoryIds: [...(srv.compatibleVehicleCategoryIds ?? [])],
        requiredEquipmentIds: [...(srv.requiredEquipmentIds ?? [])],
        requiredSkillLevel: srv.requiredSkillLevel ?? 1,
        options: chosenOpts.map((o) => ({
          name: o.name,
          additionalPriceXof: o.additionalPriceXof,
          additionalDurationMinutes: o.additionalDurationMinutes,
        })),
        subtotalXof: unitPrice + optsPrice,
      };
    });
}

/**
 * Remise forfaitaire : écart entre la somme des prix unitaires des
 * prestations incluses dans le forfait et le prix du forfait
 * (sémantique historique du wizard, figée par les tests).
 */
export function computePackageDiscount(
  snapshots: OrderServiceSnapshot[],
  pkg: Pick<ServicePackage, 'serviceIds' | 'priceXof'>,
): number {
  const sumIncluded = snapshots
    .filter((s) => pkg.serviceIds.includes(s.serviceId))
    .reduce((sum, s) => sum + s.unitPriceXof, 0);
  return Math.max(0, sumIncluded - pkg.priceXof);
}
