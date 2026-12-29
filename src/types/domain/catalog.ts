/** Catalogue (catégories, prestations, baies, équipe, clients). (Phase 8 : `domain.ts` éclaté, baril `index.ts`). */
import { type VehicleSizeClass, type BayStatus, type EmployeeStatus } from './enums';

export interface VehicleCategory {
  id: string;
  name: string;
  description?: string;
  /** Icône courte (emoji ou glyphe, ≤16 caractères) affichée dans les listes (§4.2). */
  icon?: string;
  /** Image de la catégorie (§4.2) : URL http(s) ou chemin local, jamais de data:. */
  imageUrl?: string;
  sizeClass: VehicleSizeClass;
  sortOrder: number;
  isActive: boolean;
}

export interface ServiceCategory {
  id: string;
  name: string;
  description?: string;
  color: string;
  sortOrder: number;
  isActive: boolean;
}

export interface ServiceOption {
  id: string;
  name: string;
  additionalPriceXof: number;
  additionalDurationMinutes: number;
}

export interface ServiceItem {
  id: string;
  categoryId: string;
  name: string;
  description?: string;
  estimatedDurationMinutes: number;
  requiredTeamSizeMin: number;
  requiredTeamSizeMax: number;
  basePriceXof: number;
  pricesByCategory?: Record<string, number>;
  compatibleVehicleCategoryIds?: string[];
  /** Équipements que la baie doit posséder pour cette prestation (§19). */
  requiredEquipmentIds?: string[];
  /** Niveau de maîtrise minimal requis sur cette prestation (§19) : 1 confirmé, 2 expérimenté, 3 expert. Absent = 1. */
  requiredSkillLevel?: number;
  options?: ServiceOption[];
  isActive: boolean;
}

export interface ServicePackage {
  id: string;
  name: string;
  description?: string;
  priceXof: number;
  serviceIds: string[];
  isActive: boolean;
}

export interface Bay {
  id: string;
  name: string;
  code: string;
  description?: string;
  vehicleSizeLimit: VehicleSizeClass;
  status: BayStatus;
  isActive: boolean;
  compatibleServiceCategoryIds: string[];
  compatibleVehicleCategoryIds: string[];
  equipmentLabel?: string;
  /** Équipements structurés installés (§19) ; absent = aucun contrôle. */
  equipmentIds?: string[];
  currentWashOrderId?: string;
  currentTicketNumber?: string;
  currentVehicleLabel?: string;
  currentRegistration?: string;
  currentWorkerNames?: string[];
  assignedAtMs?: number;
  startedAtMs?: number;
  estimatedDurationMinutes?: number;
}

export interface EmployeeSchedule {
  /** Jours travaillés : 0 = dimanche … 6 = samedi (Date.getDay()). Vide/absent = tous les jours. */
  workDays?: number[];
  /** Début du quart en heure locale (0-23). */
  startHour?: number;
  /** Fin du quart en heure locale (1-24) ; ≤ startHour = quart de nuit traversant minuit. */
  endHour?: number;
}

export interface Employee {
  id: string;
  firstName: string;
  lastName: string;
  phone?: string;
  /** URL photo du laveur (§6.1) : http(s) ou chemin local ; vide = initiales. */
  photoUrl?: string;
  status: EmployeeStatus;
  skillServiceIds: string[];
  /** Niveau par prestation (§19) : 1 confirmé, 2 expérimenté, 3 expert. Absent pour un service maîtrisé = 1. */
  skillLevels?: Record<string, number>;
  /** Quart de travail (§19) ; absent = toujours disponible. */
  schedule?: EmployeeSchedule;
  maxConcurrentAssignments: number;
  currentAssignmentCount: number;
  completedTodayCount?: number;
  lastCompletedDayKey?: string;
  isActive: boolean;
}

export interface Customer {
  id: string;
  firstName: string;
  lastName?: string;
  phone?: string;
  email?: string;
  notes?: string;
  visitCount: number;
}

export interface Vehicle {
  id: string;
  customerId?: string;
  vehicleCategoryId: string;
  registrationNumber?: string;
  brand?: string;
  model?: string;
  color?: string;
  notes?: string;
  /** Nombre de lavages liés à ce véhicule (incrémenté par la création de commande). */
  visitCount?: number;
}
