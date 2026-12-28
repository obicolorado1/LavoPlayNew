import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

// Phase 9 (§15, gestion des versions) : en mode autoUpdate, le nouveau
// service worker prend le contrôle dès son activation ; on recharge
// alors proprement les onglets déjà ouverts (une seule fois, et
// jamais au premier chargement/installation). Vérification périodique
// des mises à jour pour les sessions longues.
if ('serviceWorker' in navigator) {
  const hadController = !!navigator.serviceWorker.controller;
  let reloading = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController || reloading) return;
    reloading = true;
    window.location.reload();
  });

  registerSW({
    immediate: true,
    onRegisteredSW(_swUrl, registration) {
      if (!registration) return;
      const checkForUpdate = () => {
        void registration.update().catch(() => {
          // Réseau indisponible : la vérification sera retentée plus tard.
        });
      };
      window.setInterval(checkForUpdate, 30 * 60 * 1000);
      document.addEventListener('visibilitychange', () => {
        if (!document.hidden) checkForUpdate();
      });
    },
  });
}

createRoot(document.getElementById('root')!).render(<App />);
