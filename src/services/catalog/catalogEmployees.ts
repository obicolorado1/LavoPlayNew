import { doc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { db, handleFirestoreError, makeId, OperationType } from '../../lib/firebase';
import { clampInt, clampStr, getDayKey } from '../../lib/format';
import { type Employee, type EmployeeStatus } from '../../types/domain';

export async function saveEmployee(
  stationId: string,
  input: Pick<
    Employee,
    'firstName' | 'lastName' | 'phone' | 'photoUrl' | 'skillServiceIds' | 'skillLevels' | 'maxConcurrentAssignments' | 'isActive'
  > & { id?: string | undefined; status?: EmployeeStatus | undefined },
): Promise<string> {
  const id = input.id || makeId('emp');
  const ref = doc(db, 'stations', stationId, 'employees', id);
  const rawPhoto = clampStr(input.photoUrl, 500);
  const safePhoto =
    rawPhoto.startsWith('https://') || rawPhoto.startsWith('http://') || rawPhoto.startsWith('/')
      ? rawPhoto
      : '';
  const safeLevels: Record<string, number> = {};
  for (const sid of input.skillServiceIds.slice(0, 25)) {
    safeLevels[sid] = clampInt(input.skillLevels?.[sid], 1, 3);
  }
  try {
    if (input.id) {
      await updateDoc(ref, {
        firstName: clampStr(input.firstName, 60),
        lastName: clampStr(input.lastName, 60),
        phone: clampStr(input.phone, 40),
        photoUrl: safePhoto,
        skillServiceIds: input.skillServiceIds.slice(0, 25),
        skillLevels: safeLevels,
        maxConcurrentAssignments: clampInt(input.maxConcurrentAssignments, 1, 5),
        isActive: input.isActive,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        firstName: clampStr(input.firstName, 60),
        lastName: clampStr(input.lastName, 60),
        phone: clampStr(input.phone, 40),
        photoUrl: safePhoto,
        status: input.status ?? 'AVAILABLE',
        skillServiceIds: input.skillServiceIds.slice(0, 25),
        skillLevels: safeLevels,
        maxConcurrentAssignments: clampInt(input.maxConcurrentAssignments, 1, 5),
        currentAssignmentCount: 0,
        completedTodayCount: 0,
        lastCompletedDayKey: getDayKey(),
        isActive: input.isActive,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `stations/${stationId}/employees/${id}`);
  }
}

export async function updateEmployeeStatus(
  stationId: string,
  employeeId: string,
  status: EmployeeStatus,
): Promise<void> {
  try {
    await updateDoc(doc(db, 'stations', stationId, 'employees', employeeId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `stations/${stationId}/employees/${employeeId}`);
  }
}
