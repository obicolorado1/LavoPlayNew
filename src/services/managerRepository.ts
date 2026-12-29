import { doc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { db, handleFirestoreError, makeId, OperationType } from '../lib/firebase';
import { clampStr } from '../lib/format';
import { generatePinSalt, hashPin, isValidFiveDigitPin, verifyPin } from '../lib/pinCrypto';
import type { ManagerPermissions, StationManager } from '../types/domain';
import { logAuditEvent } from './saasRepository';

export async function createStationManager(params: {
  stationId: string;
  displayName: string;
  phone?: string | undefined;
  jobTitle: string;
  pin: string;
  permissions: ManagerPermissions;
  actorId: string;
  actorName: string;
}): Promise<string> {
  if (!isValidFiveDigitPin(params.pin)) {
    throw new Error('Le code PIN doit contenir exactement 5 chiffres.');
  }
  const id = makeId('mgr');
  const salt = generatePinSalt();
  const pinHash = await hashPin(params.pin, salt);
  const nowMs = Date.now();
  try {
    await setDoc(doc(db, 'stations', params.stationId, 'managers', id), {
      displayName: clampStr(params.displayName, 80),
      phone: clampStr(params.phone, 40),
      jobTitle: clampStr(params.jobTitle || 'Gérant de station', 60),
      pinSalt: salt,
      pinHash,
      permissions: params.permissions,
      isActive: true,
      lastLoginAtMs: 0,
      createdAtMs: nowMs,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await logAuditEvent({
      stationId: params.stationId,
      actorId: params.actorId,
      actorName: params.actorName,
      category: 'SECURITY',
      action: 'MANAGER_CREATED',
      summary: `Gérant PIN créé : ${params.displayName} (${params.jobTitle})`,
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `stations/${params.stationId}/managers/${id}`);
  }
}

export async function updateStationManager(params: {
  stationId: string;
  managerId: string;
  displayName: string;
  phone?: string | undefined;
  jobTitle: string;
  permissions: ManagerPermissions;
  isActive: boolean;
  newPin?: string | undefined;
  actorId: string;
  actorName: string;
}): Promise<void> {
  const payload: Record<string, unknown> = {
    displayName: clampStr(params.displayName, 80),
    phone: clampStr(params.phone, 40),
    jobTitle: clampStr(params.jobTitle || 'Gérant de station', 60),
    permissions: params.permissions,
    isActive: params.isActive,
    updatedAt: serverTimestamp(),
  };

  if (params.newPin && params.newPin.trim().length > 0) {
    if (!isValidFiveDigitPin(params.newPin)) {
      throw new Error('Le nouveau code PIN doit contenir exactement 5 chiffres.');
    }
    const salt = generatePinSalt();
    payload.pinSalt = salt;
    payload.pinHash = await hashPin(params.newPin, salt);
  }

  try {
    await updateDoc(doc(db, 'stations', params.stationId, 'managers', params.managerId), payload);
    await logAuditEvent({
      stationId: params.stationId,
      actorId: params.actorId,
      actorName: params.actorName,
      category: 'SECURITY',
      action: 'MANAGER_UPDATED',
      summary: `Profil gérant mis à jour : ${params.displayName} (${params.isActive ? 'actif' : 'suspendu'}${params.newPin ? ', PIN réinitialisé' : ''})`,
    });
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.UPDATE,
      `stations/${params.stationId}/managers/${params.managerId}`,
    );
  }
}

export async function recordManagerLogin(
  stationId: string,
  manager: StationManager,
  ownerUid: string,
): Promise<void> {
  try {
    await updateDoc(doc(db, 'stations', stationId, 'managers', manager.id), {
      lastLoginAtMs: Date.now(),
      updatedAt: serverTimestamp(),
    });
    await logAuditEvent({
      stationId,
      actorId: ownerUid,
      actorName: `Gérant · ${manager.displayName}`,
      category: 'SECURITY',
      action: 'MANAGER_SHIFT_START',
      summary: `Ouverture de session gérant par PIN : ${manager.displayName}`,
    });
  } catch {
    // Non-blocking audit update
  }
}

export async function findManagerByPin(
  managers: StationManager[],
  pin: string,
  preferredManagerId?: string,
): Promise<StationManager | null> {
  if (!isValidFiveDigitPin(pin)) return null;
  const active = managers.filter((m) => m.isActive);
  if (preferredManagerId) {
    const target = active.find((m) => m.id === preferredManagerId);
    if (!target) return null;
    const ok = await verifyPin(pin, target.pinSalt, target.pinHash);
    return ok ? target : null;
  }
  for (const m of active) {
    const ok = await verifyPin(pin, m.pinSalt, m.pinHash);
    if (ok) return m;
  }
  return null;
}
