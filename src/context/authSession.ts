import type { ManagerPermissionKey, StationManager, UserRole } from '../types/domain';

/**
 * Helpers purs de session d'authentification (Phase 8) : code
 * d'invitation dans l'URL, persistance du gérant PIN actif en
 * sessionStorage et prédicat de permissions par rôle.
 */

/** Lecture du code d'invitation présent dans l'URL (?invite=...). */
export function readInviteFromUrl(): string {
  try {
    const params = new URLSearchParams(window.location.search);
    return (params.get('invite') || '').trim().toUpperCase();
  } catch {
    return '';
  }
}

/** Retire le code d'invitation de l'URL après consommation. */
export function clearInviteFromUrl(): void {
  try {
    const url = new URL(window.location.href);
    url.searchParams.delete('invite');
    window.history.replaceState({}, '', url.toString());
  } catch {
    // Ignore history restrictions
  }
}

function managerStorageKey(stationId: string): string {
  return `lavoflow_active_manager_${stationId}`;
}

/** Persiste la session gérant PIN pour la station donnée. */
export function saveActiveManager(stationId: string, mgr: StationManager): void {
  try {
    sessionStorage.setItem(managerStorageKey(stationId), JSON.stringify(mgr));
  } catch {
    // Ignore storage error
  }
}

/** Efface la session gérant PIN persistée pour la station donnée. */
export function clearActiveManagerStorage(stationId: string): void {
  try {
    sessionStorage.removeItem(managerStorageKey(stationId));
  } catch {
    // ignore
  }
}

/** Identifiant du gérant persisté ('' si absent ou illisible). */
export function readActiveManagerId(stationId: string): string {
  try {
    const saved = sessionStorage.getItem(managerStorageKey(stationId));
    if (saved) {
      const parsed = JSON.parse(saved) as StationManager;
      return parsed?.id || '';
    }
  } catch {
    return '';
  }
  return '';
}

/**
 * Gérant persisté relu au chargement : l'objet si présent, `undefined`
 * si aucune sauvegarde, `null` si la sauvegarde est illisible.
 */
export function readSavedManager(stationId: string): StationManager | null | undefined {
  let saved: string | null;
  try {
    saved = sessionStorage.getItem(managerStorageKey(stationId));
  } catch {
    return null;
  }
  if (!saved) return undefined;
  try {
    return JSON.parse(saved) as StationManager;
  } catch {
    return null;
  }
}

/**
 * Prédicat de permissions par rôle (hors session gérant PIN).
 * OWNER et MANAGER ont tous les droits ; RECEPTIONIST et WASHER sont
 * restreints à leurs clés métier.
 */
export function roleAllowsPermission(role: UserRole, perm: ManagerPermissionKey): boolean {
  if (role === 'OWNER') return true;
  if (role === 'MANAGER') return true;
  if (role === 'RECEPTIONIST') {
    return ['canCreateOrder', 'canManageCustomers', 'canHandleCash', 'canViewReports'].includes(
      perm,
    );
  }
  // WASHER
  return ['canManageQueue', 'canManageBays', 'canViewReports'].includes(perm);
}
