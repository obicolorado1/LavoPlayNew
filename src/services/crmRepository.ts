import { collection, doc, getDocs, query, serverTimestamp, setDoc, updateDoc, where } from 'firebase/firestore';
import { db, handleFirestoreError, makeId, OperationType } from '../lib/firebase';
import { clampInt, clampStr } from '../lib/format';
import { hasVehicleWithPlate, vehicleDisplayLabel } from '../lib/vehicleLabel';
import type { Customer, Vehicle, VehicleSizeClass } from '../types/domain';

export async function saveCustomer(
  stationId: string,
  input: Omit<Customer, 'id' | 'visitCount'> & { id?: string | undefined; visitCount?: number | undefined },
): Promise<string> {
  const id = input.id || makeId('cli');
  const ref = doc(db, 'stations', stationId, 'customers', id);
  try {
    if (input.id) {
      await updateDoc(ref, {
        firstName: clampStr(input.firstName, 60),
        lastName: clampStr(input.lastName, 60),
        phone: clampStr(input.phone, 40),
        email: clampStr(input.email, 160),
        notes: clampStr(input.notes, 300),
        visitCount: clampInt(input.visitCount ?? 0, 0, 100000),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        firstName: clampStr(input.firstName, 60),
        lastName: clampStr(input.lastName, 60),
        phone: clampStr(input.phone, 40),
        email: clampStr(input.email, 160),
        notes: clampStr(input.notes, 300),
        visitCount: clampInt(input.visitCount ?? 0, 0, 100000),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `stations/${stationId}/customers/${id}`);
  }
}

export async function saveVehicle(
  stationId: string,
  input: Omit<Vehicle, 'id'> & { id?: string },
): Promise<string> {
  const id = input.id || makeId('veh');
  const ref = doc(db, 'stations', stationId, 'vehicles', id);
  try {
    const base = {
      customerId: input.customerId || '',
      vehicleCategoryId: input.vehicleCategoryId,
      registrationNumber: clampStr(input.registrationNumber?.toUpperCase(), 30),
      brand: clampStr(input.brand, 60),
      model: clampStr(input.model, 60),
      color: clampStr(input.color, 40),
      notes: clampStr(input.notes, 240),
      updatedAt: serverTimestamp(),
    };
    if (input.id) {
      await updateDoc(ref, base);
    } else {
      await setDoc(ref, { ...base, createdAt: serverTimestamp() });
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `stations/${stationId}/vehicles/${id}`);
  }
}

/**
 * Crée le véhicule saisi librement à la réception pour un client
 * existant, sauf si un de ses véhicules porte déjà cette plaque
 * (A6 finitions). Retourne true si un véhicule a été créé.
 * Best-effort côté appelants : toute erreur doit être ignorée,
 * la commande étant déjà confirmée côté serveur.
 */
export async function createVehicleIfAbsent(
  stationId: string,
  input: { customerId: string; vehicleCategoryId: string; registrationNumber: string; brand: string },
): Promise<boolean> {
  if (hasVehicleWithPlate(await listVehiclesByCustomer(stationId, input.customerId), input.registrationNumber)) {
    return false;
  }
  await saveVehicle(stationId, {
    customerId: input.customerId,
    vehicleCategoryId: input.vehicleCategoryId,
    registrationNumber: input.registrationNumber.trim().toUpperCase(),
    brand: input.brand.trim(),
    model: '',
    color: '',
    notes: '',
  });
  return true;
}

/** Véhicules enregistrés d'un client (sélecteur de l'assistant, A6). */
export async function listVehiclesByCustomer(stationId: string, customerId: string): Promise<Vehicle[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'stations', stationId, 'vehicles'), where('customerId', '==', customerId)),
    );
    const vehicles = snap.docs.map((d) => {
      const data = d.data() as Omit<Vehicle, 'id'>;
      return { ...data, id: d.id };
    });
    vehicles.sort((a, b) => vehicleDisplayLabel(a).localeCompare(vehicleDisplayLabel(b), 'fr'));
    return vehicles;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `stations/${stationId}/vehicles`);
  }
}

export type { VehicleSizeClass };
