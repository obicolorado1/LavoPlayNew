import { collection, limit, onSnapshot, orderBy, query } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { saveCache } from '../lib/offlineDb';
import type { Bay, CashSession, Customer, Employee, Payment, WashOrder } from '../types/domain';
import type { StationSubscriptionParams } from './stationSubscriptions';

/** Abonnements opérationnels : baies, équipe, clients, commandes, paiements, sessions. */
export function subscribeStationOperations(p: StationSubscriptionParams): (() => void)[] {
  const {
    base,
    cachePrefix,
    setBays,
    setEmployees,
    setCustomers,
    setWashOrders,
    setPayments,
    setCashSessions,
  } = p;
  const unsubs: (() => void)[] = [];

  unsubs.push(
    onSnapshot(
      query(collection(db, base, 'bays'), limit(30)),
      (snap) => {
        const rows = snap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<Bay, 'id'>) }))
          .sort((a, b) => a.code.localeCompare(b.code));
        setBays(rows);
        void saveCache(`${cachePrefix}bays`, rows);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `${base}/bays`),
    ),
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, base, 'employees'), limit(40)),
      (snap) => {
        const rows = snap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<Employee, 'id'>) }))
          .sort((a, b) => a.firstName.localeCompare(b.firstName));
        setEmployees(rows);
        void saveCache(`${cachePrefix}emp`, rows);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `${base}/employees`),
    ),
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, base, 'customers'), limit(80)),
      (snap) => {
        setCustomers(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Customer, 'id'>) })));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `${base}/customers`),
    ),
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, base, 'washOrders'), orderBy('arrivalAtMs', 'desc'), limit(120)),
      (snap) => {
        setWashOrders(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<WashOrder, 'id'>) })));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `${base}/washOrders`),
    ),
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, base, 'payments'), orderBy('paidAtMs', 'desc'), limit(80)),
      (snap) => {
        setPayments(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Payment, 'id'>) })));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `${base}/payments`),
    ),
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, base, 'cashSessions'), orderBy('openedAtMs', 'desc'), limit(20)),
      (snap) => {
        setCashSessions(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<CashSession, 'id'>) })),
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `${base}/cashSessions`),
    ),
  );

  return unsubs;
}
