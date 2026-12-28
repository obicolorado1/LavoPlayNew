import type { Dispatch, SetStateAction } from 'react';
import { readCache } from '../lib/offlineDb';
import type {
  Bay,
  Employee,
  ServiceCategory,
  ServiceItem,
  ServicePackage,
  Station,
  VehicleCategory,
} from '../types/domain';

interface HydrateStationCacheParams {
  cachePrefix: string;
  setStation: Dispatch<SetStateAction<Station | null>>;
  setVehicleCategories: Dispatch<SetStateAction<VehicleCategory[]>>;
  setServiceCategories: Dispatch<SetStateAction<ServiceCategory[]>>;
  setServices: Dispatch<SetStateAction<ServiceItem[]>>;
  setPackages: Dispatch<SetStateAction<ServicePackage[]>>;
  setBays: Dispatch<SetStateAction<Bay[]>>;
  setEmployees: Dispatch<SetStateAction<Employee[]>>;
}

/**
 * Hydratation immédiate depuis le cache local (affichage instantané avant
 * l'arrivée des snapshots Firestore). Extrait du provider (Phase 8).
 */
export function hydrateStationCache({
  cachePrefix,
  setStation,
  setVehicleCategories,
  setServiceCategories,
  setServices,
  setPackages,
  setBays,
  setEmployees,
}: HydrateStationCacheParams): void {
  void (async () => {
    const [cSt, cVc, cSc, cSrv, cPkg, cBays, cEmp] = await Promise.all([
      readCache<Station>(`${cachePrefix}station`),
      readCache<VehicleCategory[]>(`${cachePrefix}vc`),
      readCache<ServiceCategory[]>(`${cachePrefix}sc`),
      readCache<ServiceItem[]>(`${cachePrefix}srv`),
      readCache<ServicePackage[]>(`${cachePrefix}pkg`),
      readCache<Bay[]>(`${cachePrefix}bays`),
      readCache<Employee[]>(`${cachePrefix}emp`),
    ]);
    if (cSt) setStation(cSt);
    if (cVc) setVehicleCategories(cVc);
    if (cSc) setServiceCategories(cSc);
    if (cSrv) setServices(cSrv);
    if (cPkg) setPackages(cPkg);
    if (cBays) setBays(cBays);
    if (cEmp) setEmployees(cEmp);
  })();
}
