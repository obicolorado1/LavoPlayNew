import { collection, limit, onSnapshot, orderBy, query } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { saveCache } from '../lib/offlineDb';
import type { ServiceCategory, ServiceItem, ServicePackage, VehicleCategory } from '../types/domain';
import type { StationSubscriptionParams } from './stationSubscriptions';

/** Abonnements catalogue : catégories, prestations, forfaits (avec cache local). */
export function subscribeStationCatalog(p: StationSubscriptionParams): (() => void)[] {
  const {
    activeStationId,
    base,
    cachePrefix,
    setVehicleCategories,
    setServiceCategories,
    setServices,
    setPackages,
  } = p;
  const unsubs: (() => void)[] = [];

  unsubs.push(
    onSnapshot(
      query(collection(db, base, 'vehicleCategories'), orderBy('sortOrder'), limit(30)),
      (snap) => {
        const rows = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<VehicleCategory, 'id'>) }));
        setVehicleCategories(rows);
        void saveCache(`${cachePrefix}vc`, rows);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `${base}/vehicleCategories`),
    ),
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, base, 'serviceCategories'), orderBy('sortOrder'), limit(30)),
      (snap) => {
        const rows = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ServiceCategory, 'id'>) }));
        setServiceCategories(rows);
        void saveCache(`${cachePrefix}sc`, rows);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `${base}/serviceCategories`),
    ),
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, base, 'services'), limit(60)),
      (snap) => {
        const rows = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ServiceItem, 'id'>) }));
        setServices(rows);
        void saveCache(`${cachePrefix}srv`, rows);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `${base}/services`),
    ),
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, base, 'packages'), limit(30)),
      (snap) => {
        const rows = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ServicePackage, 'id'>) }));
        setPackages(rows);
        void saveCache(`${cachePrefix}pkg`, rows);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `${base}/packages`),
    ),
  );

  return unsubs;
}
