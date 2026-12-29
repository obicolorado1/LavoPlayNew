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
import { fetchUserStations, setActiveStationRemote } from '../services/saasRepository';
import { syncUserProfile } from '../services/stationRepository';
import type {
  ManagerPermissionKey,
  Station,
  StationManager,
  UserProfile,
  UserRole,
} from '../types/domain';
import { clearInviteFromUrl, readInviteFromUrl, roleAllowsPermission } from './authSession';
import { useManagerSession } from './useManagerSession';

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

/**
 * Contexte d'authentification : session Google, profil et stations de
 * l'utilisateur, station active et rôle. La session gérant PIN est
 * gérée par useManagerSession et les helpers purs vivent dans
 * authSession (Phase 8).
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [userStations, setUserStations] = useState<Station[]>([]);
  const [activeStationId, setActiveStationId] = useState('');
  const [role, setRole] = useState<UserRole>('OWNER');
  const [pendingInviteCode, setPendingInviteCode] = useState<string>(() => readInviteFromUrl());
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState('');

  const {
    activeManager,
    isManagerMode,
    enterManagerSession,
    syncActiveManagerFromList,
    exitManagerSessionWithOwnerVerify,
    restoreSavedManager,
    clearManagerSession,
    resetActiveManager,
  } = useManagerSession({ activeStationId, user, profileDisplayName: profile?.displayName });

  const isPlatformAdmin =
    Boolean(user?.emailVerified) &&
    (user?.email || '').toLowerCase() === PLATFORM_ADMIN_EMAIL.toLowerCase();

  const actorDisplayName = activeManager
    ? `Gérant · ${activeManager.displayName}`
    : profile?.displayName || 'Propriétaire';

  const can = useCallback(
    (perm: ManagerPermissionKey): boolean => {
      if (activeManager) {
        return activeManager.isActive && Boolean(activeManager.permissions?.[perm]);
      }
      return roleAllowsPermission(role, perm);
    },
    [activeManager, role],
  );

  const clearPendingInvite = useCallback(() => {
    setPendingInviteCode('');
    clearInviteFromUrl();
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
        restoreSavedManager(chosen);
      }
    },
    [loadRole, restoreSavedManager],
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
        resetActiveManager();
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
  }, [hydrateUser, resetActiveManager]);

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
    clearManagerSession();
    await signOut(auth);
  };

  const selectStation = (stationId: string) => {
    resetActiveManager();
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
