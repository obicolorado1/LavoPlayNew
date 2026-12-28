import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { auth, db, googleProvider, testConnection } from '../lib/firebase';
import { PLATFORM_ADMIN_EMAIL } from '../lib/saasPlans';
import { fetchUserStations, logAuditEvent, setActiveStationRemote } from '../services/saasRepository';
import { syncUserProfile } from '../services/stationRepository';
import type {
  ManagerPermissionKey,
  Station,
  StationManager,
  UserProfile,
  UserRole,
} from '../types/domain';

interface AuthContextValue {
  user: User | null;
  profile: UserProfile | null;
  userStations: Station[];
  activeStationId: string;
  role: UserRole;
  activeManager: StationManager | null;
  isManagerMode: boolean;
  actorDisplayName: string;
  can: (perm: ManagerPermissionKey) => boolean;
  enterManagerSession: (mgr: StationManager) => void;
  syncActiveManagerFromList: (managers: StationManager[]) => void;
  exitManagerSessionWithOwnerVerify: () => Promise<boolean>;
  isPlatformAdmin: boolean;
  pendingInviteCode: string;
  clearPendingInvite: () => void;
  authReady: boolean;
  authError: string;
  signInGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  selectStation: (stationId: string) => void;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function readInviteFromUrl(): string {
  try {
    const params = new URLSearchParams(window.location.search);
    return (params.get('invite') || '').trim().toUpperCase();
  } catch {
    return '';
  }
}

function managerStorageKey(stationId: string): string {
  return `lavoflow_active_manager_${stationId}`;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [userStations, setUserStations] = useState<Station[]>([]);
  const [activeStationId, setActiveStationId] = useState('');
  const [role, setRole] = useState<UserRole>('OWNER');
  const [activeManager, setActiveManager] = useState<StationManager | null>(null);
  const [pendingInviteCode, setPendingInviteCode] = useState<string>(() => readInviteFromUrl());
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState('');

  const isPlatformAdmin =
    Boolean(user?.emailVerified) &&
    (user?.email || '').toLowerCase() === PLATFORM_ADMIN_EMAIL.toLowerCase();

  const isManagerMode = activeManager !== null;

  const actorDisplayName = activeManager
    ? `Gérant · ${activeManager.displayName}`
    : profile?.displayName || 'Propriétaire';

  const can = useCallback(
    (perm: ManagerPermissionKey): boolean => {
      if (activeManager) {
        return activeManager.isActive && Boolean(activeManager.permissions?.[perm]);
      }
      if (role === 'OWNER') return true;
      if (role === 'MANAGER') return perm !== 'canContactSupport' ? true : true;
      if (role === 'RECEPTIONIST') {
        return ['canCreateOrder', 'canManageCustomers', 'canHandleCash', 'canViewReports'].includes(
          perm,
        );
      }
      // WASHER
      return ['canManageQueue', 'canManageBays', 'canViewReports'].includes(perm);
    },
    [activeManager, role],
  );

  const enterManagerSession = useCallback(
    (mgr: StationManager) => {
      setActiveManager(mgr);
      if (activeStationId) {
        try {
          sessionStorage.setItem(managerStorageKey(activeStationId), JSON.stringify(mgr));
        } catch {
          // Ignore storage error
        }
      }
    },
    [activeStationId],
  );

  const syncActiveManagerFromList = useCallback(
    (managers: StationManager[]) => {
      if (!activeStationId) return;
      let currentId = activeManager?.id || '';
      if (!currentId) {
        try {
          const saved = sessionStorage.getItem(managerStorageKey(activeStationId));
          if (saved) {
            const parsed = JSON.parse(saved) as StationManager;
            currentId = parsed?.id || '';
          }
        } catch {
          currentId = '';
        }
      }
      if (!currentId) return;
      const latest = managers.find((m) => m.id === currentId);
      if (!latest || !latest.isActive) {
        setActiveManager(null);
        try {
          sessionStorage.removeItem(managerStorageKey(activeStationId));
        } catch {
          // ignore
        }
        return;
      }
      setActiveManager(latest);
      try {
        sessionStorage.setItem(managerStorageKey(activeStationId), JSON.stringify(latest));
      } catch {
        // ignore
      }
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
        try {
          sessionStorage.removeItem(managerStorageKey(activeStationId));
        } catch {
          // ignore
        }
        if (prevMgr && user) {
          void logAuditEvent({
            stationId: activeStationId,
            actorId: user.uid,
            actorName: profile?.displayName || 'Propriétaire',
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
  }, [activeManager, activeStationId, user, profile?.displayName]);

  const clearPendingInvite = useCallback(() => {
    setPendingInviteCode('');
    try {
      const url = new URL(window.location.href);
      url.searchParams.delete('invite');
      window.history.replaceState({}, '', url.toString());
    } catch {
      // Ignore history restrictions
    }
  }, []);

  const loadRole = useCallback(async (stationId: string, uid: string) => {
    if (!stationId) return;
    try {
      const mSnap = await getDoc(doc(db, 'stations', stationId, 'members', uid));
      if (mSnap.exists()) {
        setRole((mSnap.data().role as UserRole) || 'WASHER');
      }
    } catch {
      // Fallback safely while offline
    }
  }, []);

  const hydrateUser = useCallback(
    async (nextUser: User) => {
      const synced = await syncUserProfile(nextUser);
      setProfile(synced);
      const stations = await fetchUserStations(synced.stationIds);
      setUserStations(stations);
      const validIds = stations.map((s) => s.id);
      const chosen =
        synced.activeStationId && validIds.includes(synced.activeStationId)
          ? synced.activeStationId
          : synced.activeStationId || synced.stationIds[0] || '';
      setActiveStationId(chosen);
      if (chosen) {
        await loadRole(chosen, nextUser.uid);
        try {
          const saved = sessionStorage.getItem(managerStorageKey(chosen));
          if (saved) setActiveManager(JSON.parse(saved) as StationManager);
        } catch {
          setActiveManager(null);
        }
      }
    },
    [loadRole],
  );

  const refreshProfile = useCallback(async () => {
    const current = auth.currentUser;
    if (!current) return;
    await hydrateUser(current);
  }, [hydrateUser]);

  useEffect(() => {
    void testConnection();
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthError('');
      if (!nextUser) {
        setProfile(null);
        setUserStations([]);
        setActiveStationId('');
        setActiveManager(null);
        setAuthReady(true);
        return;
      }
      try {
        await hydrateUser(nextUser);
      } catch (err) {
        console.error(err);
        setAuthError('Impossible de charger le profil. Vérifiez votre connexion.');
      } finally {
        setAuthReady(true);
      }
    });
    return unsub;
  }, [hydrateUser]);

  const signInGoogle = async () => {
    setAuthError('');
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (!msg.includes('popup-closed-by-user')) {
        setAuthError('Échec de la connexion Google. Veuillez réessayer.');
      }
    }
  };

  const logout = async () => {
    if (activeStationId) {
      try {
        sessionStorage.removeItem(managerStorageKey(activeStationId));
      } catch {
        // ignore
      }
    }
    setActiveManager(null);
    await signOut(auth);
  };

  const selectStation = (stationId: string) => {
    setActiveManager(null);
    setActiveStationId(stationId);
    if (user) {
      void loadRole(stationId, user.uid);
      void setActiveStationRemote(user.uid, stationId);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        userStations,
        activeStationId,
        role,
        activeManager,
        isManagerMode,
        actorDisplayName,
        can,
        enterManagerSession,
        syncActiveManagerFromList,
        exitManagerSessionWithOwnerVerify,
        isPlatformAdmin,
        pendingInviteCode,
        clearPendingInvite,
        authReady,
        authError,
        signInGoogle,
        logout,
        selectStation,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
