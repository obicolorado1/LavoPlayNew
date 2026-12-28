import type { Bay, Employee, VehicleCategory, WashOrder } from '../types/domain';
import {
  getOrderRequirements,
  isBayCompatibleWithOrder,
  workerCoversSkills,
} from './resourceAllocationService';

export interface AssignmentCompatibilityResult {
  ok: boolean;
  errors: string[];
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
 * La disponibilité/capacité des laveurs et le statut AVAILABLE de la baie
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

  const bayCheck = isBayCompatibleWithOrder(bay, order, vehicleCategories);
  if (!bayCheck.ok) {
    errors.push(bayCheck.reason ?? 'Baie incompatible avec ce véhicule.');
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
      errors.push(
        `Prestation « ${snap.serviceName} » incompatible avec la catégorie ${order.vehicleCategoryName || order.vehicleCategoryId}.`,
      );
    }
  }

  const { requiredServiceIds, minTeamSize, maxTeamSize } = getOrderRequirements(order);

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
    errors.push(
      'Les laveurs sélectionnés ne couvrent pas toutes les compétences requises par les prestations commandées.',
    );
  }

  return { ok: errors.length === 0, errors };
}
