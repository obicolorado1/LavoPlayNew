import { MotionConfig } from 'motion/react';
import { AppGate } from './app/AppGate';
import { ErrorBoundary } from './components/ui/ErrorBoundary';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';

/**
 * Racine de l'application : composition des providers uniquement.
 * La porte d'entrée (AppGate), l'espace station (AuthenticatedWorkspace),
 * ses modales et les vues lazy vivent dans src/app/ (Phase 8).
 */
export default function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <MotionConfig reducedMotion="user">
          <AuthProvider>
            <AppGate />
          </AuthProvider>
        </MotionConfig>
      </ThemeProvider>
    </ErrorBoundary>
  );
}
