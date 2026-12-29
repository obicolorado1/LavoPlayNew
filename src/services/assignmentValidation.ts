import type { Bay, Employee, VehicleCategory, WashOrder } from '../types/domain';
import {
  getOrderRequirements,
  isBayCompatibleWithOrder,
  getWorkerSkillLevel, workerCoversSkills, workerMeetsSkillLevels,
} from './resourceAllocationService';

export interface AssignmentCompatibilityResult {
  ok: boolean;
  errors: string[];
  /**
   * Sous-ensemble des erreurs qu'une dérogation motivée (§8.5) peut
   * outrepasser : incompatibilités de baie, de prestation et de
   * compétences. Les bornes de taille d'équipe restent bloquantes.
   */
  overridableErrors: string[];
}

/**
 * Validation de compatibilité d'une affectation (Phase 5 / anomalie A1).
 *
 * Fonction pure, utilisée à la fois par l'UI (sélection manuelle) et par
 * les transactions Firestore d'affectation/réaffectation, afin qu'un appel
 * direct aux fonctions de données ne puisse jamais créer une affectation
 * incompatible (cf. §8.5/§8.6 : « bloquer les opérations incompatibles »,
 * « ne jamais se fier uniquement à l'état affiché dans le frontend »).
 *
 * Contrôles (conditions obligatoires, jamais compensées par un score) :
 * 1. Compatibilité de la baie : active, gabarit, catégories de véhicules
 *    et de prestations acceptées (listes vides = aucune restriction,
 *    sémantique historique déjà appliquée par l'analyse de suggestions).
 * 2. Couverture complète des compétences requises par l'équipe.
 * 3. Taille d'équipe entre le min et le max exigés par les prestations.
 *
 * Une dérogation exceptionnelle (§8.5) peut outrepasser les seules
 * erreurs `overridableErrors` (motif ≥ 8 caractères, tracé dans
 * l'affectation) ; disponibilité, capacité et bornes d'équipe restent
 * bloquantes. La disponibilité/capacité des laveurs et le statut AVAILABLE de la baie
 * sont revérifiés séparément dans les transactions (messages adaptés au
 * contexte assign/réassign). La baie reçue doit représenter la candidate
 * à tester : en réaffectation sur la même baie, l'appelant la présente
 * avec le statut AVAILABLE pour ne tester que la compatibilité.
 */
export function validateAssignmentCompatibility(input: {
  order: WashOrder;
  bay: Bay;
  workers: Employee[];
  vehicleCategories: VehicleCategory[];
}): AssignmentCompatibilityResult {
  const { order, bay, workers, vehicleCategories } = input;
  const errors: string[] = [];
  const overridableErrors: string[] = [];

  const bayCheck = isBayCompatibleWithOrder(bay, order, vehicleCategories);
  if (!bayCheck.ok) {
    const bayError = bayCheck.reason ?? 'Baie incompatible avec ce véhicule.';
    errors.push(bayError);
    overridableErrors.push(bayError);
  }

  // Compatibilité prestation ↔ catégorie de véhicule, revérifiée sur le
  // snapshot de la commande (§4.4) ; absente sur les anciennes commandes.
  const reportedIncompatible = new Set<string>();
  for (const snap of order.servicesSnapshot ?? []) {
    const compat = snap.compatibleVehicleCategoryIds;
    if (
      compat &&
      compat.length > 0 &&
      !compat.includes(order.vehicleCategoryId) &&
      !reportedIncompatible.has(snap.serviceId)
    ) {
      reportedIncompatible.add(snap.serviceId);
      const serviceError = `Prestation « ${snap.serviceName} » incompatible avec la catégorie ${order.vehicleCategoryName || order.vehicleCategoryId}.`;
      errors.push(serviceError);
      overridableErrors.push(serviceError);
    }
  }

  const { requiredServiceIds, skillRequirements, minTeamSize, maxTeamSize } = getOrderRequirements(order);

  if (workers.length < minTeamSize) {
    errors.push(
      `Équipe trop petite : ${workers.length} laveur(s) sélectionné(s), minimum requis ${minTeamSize}.`,
    );
  }
  if (workers.length > maxTeamSize) {
    errors.push(
      `Équipe trop grande : ${workers.length} laveurs sélectionnés, maximum autorisé ${maxTeamSize} pour ces prestations.`,
    );
  }
  if (!workerCoversSkills(workers, requiredServiceIds)) {
    const skillsError =
      'Les laveurs sélectionnés ne couvrent pas toutes les compétences requises par les prestations commandées.';
    errors.push(skillsError);
    overridableErrors.push(skillsError);
  } else if (!workerMeetsSkillLevels(workers, skillRequirements)) {
    const underLevel = skillRequirements.filter(
      (r) =>
        r.minLevel > 1 &&
        !workers.some((w) => getWorkerSkillLevel(w, r.serviceId) >= r.minLevel),
    );
    const names = underLevel
      .map(
        (r) =>
          order.servicesSnapshot.find((s) => s.serviceId === r.serviceId)?.serviceName ??
          r.serviceId,
      )
      .join(', ');
    const levelError = `Niveau insuffisant pour : ${names} (expérimenté/expert requis — dérogation possible avec motif).`;
    errors.push(levelError);
    overridableErrors.push(levelError);
  }

  return { ok: errors.length === 0, errors, overridableErrors };
}
