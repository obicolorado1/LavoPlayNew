import { doc, serverTimestamp, writeBatch } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { getDayKey } from '../lib/format';
import {
  PRESET_BAYS,
  PRESET_EMPLOYEES,
  PRESET_PACKAGE,
  PRESET_SERVICES,
  PRESET_SERVICE_CATEGORIES,
  PRESET_VEHICLE_CATEGORIES,
} from './stationPresetData';

/**
 * Preset initial gardé (une seule fois par station, déclenché par
 * l'utilisateur) : crée catégories véhicule/prestation, prestations
 * tarifées, forfait, baies et laveurs qualifiés. Les données vivent
 * dans `stationPresetData.ts` (Phase 8).
 */
export async function seedStationPreset(stationId: string, alreadySeeded: boolean): Promise<void> {
  if (alreadySeeded) return;
  try {
    const batch = writeBatch(db);

    for (const c of PRESET_VEHICLE_CATEGORIES) {
      batch.set(doc(db, 'stations', stationId, 'vehicleCategories', c.id), {
        name: c.name,
        description: '',
        icon: c.icon,
        sizeClass: c.sizeClass,
        sortOrder: c.sortOrder,
        isActive: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    for (const c of PRESET_SERVICE_CATEGORIES) {
      batch.set(doc(db, 'stations', stationId, 'serviceCategories', c.id), {
        name: c.name,
        description: '',
        color: c.color,
        sortOrder: c.sortOrder,
        isActive: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    for (const s of PRESET_SERVICES) {
      batch.set(doc(db, 'stations', stationId, 'services', s.id), {
        categoryId: s.categoryId,
        name: s.name,
        description: s.description,
        estimatedDurationMinutes: s.estimatedDurationMinutes,
        requiredTeamSizeMin: s.requiredTeamSizeMin,
        requiredTeamSizeMax: s.requiredTeamSizeMax,
        basePriceXof: s.basePriceXof,
        pricesByCategory: s.pricesByCategory,
        compatibleVehicleCategoryIds: [],
        requiredEquipmentIds: s.requiredEquipmentIds ?? [],
        requiredSkillLevel: s.requiredSkillLevel ?? 1,
        options: s.options,
        isActive: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    batch.set(doc(db, 'stations', stationId, 'packages', PRESET_PACKAGE.id), {
      name: PRESET_PACKAGE.name,
      description: PRESET_PACKAGE.description,
      priceXof: PRESET_PACKAGE.priceXof,
      serviceIds: PRESET_PACKAGE.serviceIds,
      isActive: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    for (const b of PRESET_BAYS) {
      batch.set(doc(db, 'stations', stationId, 'bays', b.id), {
        name: b.name,
        code: b.code,
        description: '',
        vehicleSizeLimit: b.vehicleSizeLimit,
        status: 'AVAILABLE',
        isActive: true,
        compatibleServiceCategoryIds: b.compatibleServiceCategoryIds,
        compatibleVehicleCategoryIds: [],
        equipmentLabel: b.equipmentLabel,
        equipmentIds: b.equipmentIds,
        currentWashOrderId: '',
        currentTicketNumber: '',
        currentVehicleLabel: '',
        currentRegistration: '',
        currentWorkerNames: [],
        assignedAtMs: 0,
        startedAtMs: 0,
        estimatedDurationMinutes: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    for (const e of PRESET_EMPLOYEES) {
      batch.set(doc(db, 'stations', stationId, 'employees', e.id), {
        firstName: e.firstName,
        lastName: e.lastName,
        phone: e.phone,
        status: 'AVAILABLE',
        skillServiceIds: e.skillServiceIds,
        skillLevels: e.skillLevels ?? {},
        ...(e.schedule ? { schedule: e.schedule } : {}),
        maxConcurrentAssignments: 1,
        currentAssignmentCount: 0,
        completedTodayCount: 0,
        lastCompletedDayKey: getDayKey(),
        isActive: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    batch.update(doc(db, 'stations', stationId), {
      demoSeeded: true,
      updatedAt: serverTimestamp(),
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `stations/${stationId}/preset`);
  }
}
