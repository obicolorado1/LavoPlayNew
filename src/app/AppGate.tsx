import { Suspense, useCallback, useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { StationDataProvider } from '../context/StationDataContext';
import { AuthScreen } from '../features/auth/AuthScreen';
import { checkIsWebmasterRoute, ViewFallback, WebmasterPortal } from './lazyViews';
import { AuthenticatedWorkspace } from './AuthenticatedWorkspace';

/**
 * Porte d'entrée de l'app : attente de l'auth, route dédiée webmaster
 * (/webmaster), écran public si non connecté, sinon l'espace station.
 */
export function AppGate() {
  const { user, authReady } = useAuth();
  const [isWebmasterRoute, setIsWebmasterRoute] = useState<boolean>(() => checkIsWebmasterRoute());

  useEffect(() => {
    const sync = () => setIsWebmasterRoute(checkIsWebmasterRoute());
    window.addEventListener('popstate', sync);
    window.addEventListener('hashchange', sync);
    return () => {
      window.removeEventListener('popstate', sync);
      window.removeEventListener('hashchange', sync);
    };
  }, []);

  const exitWebmaster = useCallback(() => {
    window.history.pushState({}, '', '/');
    setIsWebmasterRoute(false);
  }, []);

  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#090D14]">
        <div className="w-8 h-8 rounded-full border-2 border-sky-500 border-t-transparent animate-spin" />
      </div>
    );
  }

  // Dedicated webmaster SaaS admin route (/webmaster or #/webmaster)
  if (isWebmasterRoute) {
    return (
      <Suspense fallback={<ViewFallback />}>
        <WebmasterPortal onExitToApp={exitWebmaster} />
      </Suspense>
    );
  }

  if (!user) {
    return <AuthScreen />;
  }

  return (
    <StationDataProvider>
      <AuthenticatedWorkspace />
    </StationDataProvider>
  );
}
