import { doc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { db, handleFirestoreError, makeId, OperationType } from '../../lib/firebase';
import { clampInt, clampStr } from '../../lib/format';
import { type ServiceItem, type ServicePackage, type VehicleSizeClass, type WashOrderStatus } from '../../types/domain';

/** Icône de catégorie (§4.2) : glyphe court, tronqué par points de code (16 max). */
function sanitizeCategoryIcon(value: string): string {
  return [...value.trim()].slice(0, 16).join('');
}

/** Image de catégorie (§4.2) : URLs http(s) ou chemins locaux uniquement (jamais de data:). */
function sanitizeCategoryImageUrl(value: string): string {
  const v = clampStr(value, 500);
  return v.startsWith('https://') || v.startsWith('http://') || v.startsWith('/') ? v : '';
}

export async function saveVehicleCategory(
  stationId: string,
  input: { id?: string; name: string; description?: string | undefined; icon?: string | undefined; imageUrl?: string | undefined; sizeClass: VehicleSizeClass; sortOrder: number; isActive: boolean },
): Promise<string> {
  const id = input.id || makeId('vc');
  const ref = doc(db, 'stations', stationId, 'vehicleCategories', id);
  try {
    const base = {
      name: clampStr(input.name, 60),
      description: clampStr(input.description, 200),
      // Absents = inchangés : réordonnancement/activation ne doivent jamais effacer icône ni image.
      ...(input.icon !== undefined ? { icon: sanitizeCategoryIcon(input.icon) } : {}),
      ...(input.imageUrl !== undefined ? { imageUrl: sanitizeCategoryImageUrl(input.imageUrl) } : {}),
      sizeClass: input.sizeClass,
      sortOrder: clampInt(input.sortOrder, 0, 1000),
      isActive: input.isActive,
      updatedAt: serverTimestamp(),
    };
    if (input.id) {
      await updateDoc(ref, base);
    } else {
      await setDoc(ref, { ...base, createdAt: serverTimestamp() });
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `stations/${stationId}/vehicleCategories/${id}`);
  }
}

export async function saveServiceCategory(
  stationId: string,
  input: { id?: string; name: string; description?: string | undefined; color: string; sortOrder: number; isActive: boolean },
): Promise<string> {
  const id = input.id || makeId('sc');
  const ref = doc(db, 'stations', stationId, 'serviceCategories', id);
  try {
    const base = {
      name: clampStr(input.name, 60),
      description: clampStr(input.description, 200),
      color: clampStr(input.color || '#38BDF8', 20),
      sortOrder: clampInt(input.sortOrder, 0, 1000),
      isActive: input.isActive,
      updatedAt: serverTimestamp(),
    };
    if (input.id) {
      await updateDoc(ref, base);
    } else {
      await setDoc(ref, { ...base, createdAt: serverTimestamp() });
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `stations/${stationId}/serviceCategories/${id}`);
  }
}

export async function saveServiceItem(
  stationId: string,
  input: Omit<ServiceItem, 'id'> & { id?: string | undefined },
): Promise<string> {
  const id = input.id || makeId('srv');
  const ref = doc(db, 'stations', stationId, 'services', id);
  const minTeam = clampInt(input.requiredTeamSizeMin, 1, 5);
  const maxTeam = clampInt(Math.max(minTeam, input.requiredTeamSizeMax), minTeam, 5);
  try {
    const base = {
      categoryId: input.categoryId,
      name: clampStr(input.name, 80),
      description: clampStr(input.description, 280),
      estimatedDurationMinutes: clampInt(input.estimatedDurationMinutes, 5, 480),
      requiredTeamSizeMin: minTeam,
      requiredTeamSizeMax: maxTeam,
      basePriceXof: clampInt(input.basePriceXof, 0, 5000000),
      pricesByCategory: input.pricesByCategory ?? {},
      compatibleVehicleCategoryIds: (input.compatibleVehicleCategoryIds ?? []).slice(0, 15),
      requiredEquipmentIds: (input.requiredEquipmentIds ?? []).slice(0, 10),
      requiredSkillLevel: clampInt(input.requiredSkillLevel ?? 1, 1, 3),
      options: (input.options ?? []).slice(0, 10),
      isActive: input.isActive,
      updatedAt: serverTimestamp(),
    };
    if (input.id) {
      await updateDoc(ref, base);
    } else {
      await setDoc(ref, { ...base, createdAt: serverTimestamp() });
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `stations/${stationId}/services/${id}`);
  }
}

export async function saveServicePackage(
  stationId: string,
  input: Omit<ServicePackage, 'id'> & { id?: string | undefined },
): Promise<string> {
  const id = input.id || makeId('pkg');
  const ref = doc(db, 'stations', stationId, 'packages', id);
  try {
    const base = {
      name: clampStr(input.name, 80),
      description: clampStr(input.description, 280),
      priceXof: clampInt(input.priceXof, 0, 5000000),
      serviceIds: input.serviceIds.slice(0, 10),
      isActive: input.isActive,
      updatedAt: serverTimestamp(),
    };
    if (input.id) {
      await updateDoc(ref, base);
    } else {
      await setDoc(ref, { ...base, createdAt: serverTimestamp() });
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `stations/${stationId}/packages/${id}`);
  }
}
