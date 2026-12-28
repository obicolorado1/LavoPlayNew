/**
 * Fabriques de données de test pour le moteur métier pur.
 * Aucune donnée réelle : fixtures minimales conformes à src/types/domain.ts.
 */
import type {
  Bay,
  Employee,
  OrderServiceSnapshot,
  ServiceCategory,
  ServiceItem,
  ServicePackage,
  VehicleCategory,
  WashOrder,
} from '../../types/domain';

export const NOW = 1_700_000_000_000;

export function makeVehicleCategory(
  overrides: Partial<VehicleCategory> = {},
): VehicleCategory {
  return {
    id: 'vc-suv',
    name: 'SUV',
    sizeClass: 'L',
    sortOrder: 3,
    isActive: true,
    ...overrides,
  };
}

export function makeBay(overrides: Partial<Bay> = {}): Bay {
  return {
    id: 'bay-1',
    name: 'Baie 01',
    code: 'B01',
    vehicleSizeLimit: 'XL',
    status: 'AVAILABLE',
    isActive: true,
    compatibleServiceCategoryIds: ['sc-ext'],
    compatibleVehicleCategoryIds: ['vc-suv'],
    ...overrides,
  };
}

export function makeEmployee(overrides: Partial<Employee> = {}): Employee {
  return {
    id: 'emp-1',
    firstName: 'Koffi',
    lastName: 'Aya',
    status: 'AVAILABLE',
    skillServiceIds: ['srv-ext'],
    maxConcurrentAssignments: 1,
    currentAssignmentCount: 0,
    completedTodayCount: 0,
    isActive: true,
    ...overrides,
  };
}

export function makeSnapshot(
  overrides: Partial<OrderServiceSnapshot> = {},
): OrderServiceSnapshot {
  return {
    serviceId: 'srv-ext',
    categoryId: 'sc-ext',
    serviceName: 'Lavage extérieur',
    categoryName: 'Extérieur',
    unitPriceXof: 2500,
    durationMinutes: 20,
    requiredTeamSizeMin: 1,
    requiredTeamSizeMax: 2,
    options: [],
    subtotalXof: 2500,
    ...overrides,
  };
}

export function makeOrder(overrides: Partial<WashOrder> = {}): WashOrder {
  return {
    id: 'ord-1',
    ticketNumber: 'LAV-2026-0001',
    status: 'QUEUED',
    paymentStatus: 'UNPAID',
    queueSequence: 1,
    priority: 'NORMAL',
    vehicleCategoryId: 'vc-suv',
    vehicleCategoryName: 'SUV',
    vehicleLabel: 'Toyota RAV4',
    servicesSnapshot: [makeSnapshot()],
    subtotalXof: 2500,
    discountXof: 0,
    totalXof: 2500,
    amountPaidXof: 0,
    estimatedDurationMinutes: 20,
    arrivalAtMs: NOW,
    createdBy: 'user-test',
    ...overrides,
  };
}

export function makeService(overrides: Partial<ServiceItem> = {}): ServiceItem {
  return {
    id: 'srv-ext',
    categoryId: 'sc-ext',
    name: 'Lavage extérieur',
    estimatedDurationMinutes: 20,
    requiredTeamSizeMin: 1,
    requiredTeamSizeMax: 2,
    basePriceXof: 2000,
    pricesByCategory: { 'vc-suv': 2500 },
    compatibleVehicleCategoryIds: [],
    options: [
      { id: 'opt-1', name: 'Finition cire', additionalPriceXof: 1000, additionalDurationMinutes: 10 },
    ],
    isActive: true,
    ...overrides,
  };
}

export function makeServiceCategory(
  overrides: Partial<ServiceCategory> = {},
): ServiceCategory {
  return {
    id: 'sc-ext',
    name: 'Extérieur',
    color: '#38BDF8',
    sortOrder: 1,
    isActive: true,
    ...overrides,
  };
}

export function makePackage(overrides: Partial<ServicePackage> = {}): ServicePackage {
  return {
    id: 'pkg-1',
    name: 'Pack complet',
    priceXof: 4000,
    serviceIds: ['srv-ext', 'srv-int'],
    isActive: true,
    ...overrides,
  };
}
