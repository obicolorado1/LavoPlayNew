/**
 * Baril de compatibilité (Phase 8) : l'API publique reste
 * `./stationRepository`, l'implémentation est découpée dans
 * `stationProfile.ts`, `stationCreation.ts` et `stationSeed.ts`
 * (données du preset : `stationPresetData.ts`).
 */
export { syncUserProfile } from './stationProfile';
export { createStationWithOwner, updateStationSettings, type CreateStationInput } from './stationCreation';
export { seedStationPreset } from './stationSeed';
