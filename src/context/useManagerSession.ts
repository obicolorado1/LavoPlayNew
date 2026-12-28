import { signInWithPopup, type User } from 'firebase/auth';
import { useCallback, useState } from 'react';
import { auth, googleProvider } from '../lib/firebase';
import { logAuditEvent } from '../services/saasRepository';
import type { StationManager } from '../types/domain';
import {
  clearActiveManagerStorage,
  readActiveManagerId,
  readSavedManager,
  saveActiveManager,
} from './authSession';

interface UseManagerSessionArgs {
  activeStationId: string;
  user: User | null;
  profileDisplayName: string | undefined;
}

/**
 * Session gérant PIN (Phase 8) : activation par code PIN, synchronisation
 * avec la liste des gérants de la station, restauration depuis
 * sessionStorage et sortie vérifiée par reconnexion Google du
 * propriétaire (événement d'audit SECURITY).
 */
export function useManagerSession({
  activeStationId,
  user,
  profileDisplayName,
}: UseManagerSessionArgs) {
  const [activeManager, setActiveManager] = useState<StationManager | null>(null);

  const enterManagerSession = useCallback(
    (mgr: StationManager) => {
      setActiveManager(mgr);
      if (activeStationId) {
        saveActiveManager(activeStationId, mgr);
      }
    },
    [activeStationId],
  );

  const syncActiveManagerFromList = useCallback(
    (managers: StationManager[]) => {
      if (!activeStationId) return;
      const currentId = activeManager?.id || readActiveManagerId(activeStationId);
      if (!currentId) return;
      const latest = managers.find((m) => m.id === currentId);
      if (!latest || !latest.isActive) {
        setActiveManager(null);
        clearActiveManagerStorage(activeStationId);
        return;
      }
      setActiveManager(latest);
      saveActiveManager(activeStationId, latest);
    },
    [activeStationId, activeManager?.id],
  );

  const exitManagerSessionWithOwnerVerify = useCallback(async (): Promise<boolean> => {
    const prevMgr = activeManager;
    try {
      const result = await signInWithPopup(auth, googleProvider);
      if (user && result.user.uid !== user.uid) {
        return false;
      }
      setActiveManager(null);
      if (activeStationId) {
        clearActiveManagerStorage(activeStationId);
        if (prevMgr && user) {
          void logAuditEvent({
            stationId: activeStationId,
            actorId: user.uid,
            actorName: profileDisplayName || 'Propriétaire',
            category: 'SECURITY',
            action: 'MANAGER_SHIFT_END',
            summary: `Fin de session gérant (${prevMgr.displayName}) — retour mode Propriétaire`,
          });
        }
      }
      return true;
    } catch {
      return false;
    }
  }, [activeManager, activeStationId, user, profileDisplayName]);

  /** Restaure le gérant persisté pour une station (aucun effet si rien). */
  const restoreSavedManager = useCallback((stationId: string) => {
    const saved = readSavedManager(stationId);
    if (saved !== undefined) {
      setActiveManager(saved);
    }
  }, []);

  /** Ferme la session gérant et efface sa persistance (déconnexion). */
  const clearManagerSession = useCallback(() => {
    if (activeStationId) {
      clearActiveManagerStorage(activeStationId);
    }
    setActiveManager(null);
  }, [activeStationId]);

  /** Réinitialise l'état gérant sans toucher au stockage (changement de station). */
  const resetActiveManager = useCallback(() => {
    setActiveManager(null);
  }, []);

  return {
    activeManager,
    isManagerMode: activeManager !== null,
    enterManagerSession,
    syncActiveManagerFromList,
    exitManagerSessionWithOwnerVerify,
    restoreSavedManager,
    clearManagerSession,
    resetActiveManager,
  };
}
