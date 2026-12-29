import { defineConfig } from 'vitest/config';

/**
 * Tests d'intégration ÉMULATEUR (A2) — séparés de la suite unitaire
 * (`vitest.config.ts`, `src/**` uniquement) pour que `npm test` reste
 * verte sans émulateur. Lancer via :
 *   npm run test:emulator   (Java ≥ 21 requis, voir docs/PHASE_10_QA.md §3)
 */
export default defineConfig({
  test: {
    environment: 'node',
    include: ['emulator-tests/**/*.test.ts'],
    testTimeout: 30_000,
    hookTimeout: 60_000,
  },
});
