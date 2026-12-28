import { defineConfig } from 'vitest/config';

/**
 * Tests unitaires du moteur métier pur (file, affectation, workflow).
 * Configuration minimale volontairement découplée de vite.config.ts
 * (pas de plugin PWA/Tailwind pendant les tests).
 * Les tests des transactions Firestore relèveront de l'émulateur (Phase 1/5).
 */
export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
});
