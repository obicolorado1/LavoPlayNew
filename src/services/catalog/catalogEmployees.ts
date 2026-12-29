import { deleteField, doc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { db, handleFirestoreError, makeId, OperationType } from '../../lib/firebase';
import { clampInt, clampStr, getDayKey } from '../../lib/format';
import { type Employee, type EmployeeSchedule, type EmployeeStatus } from '../../types/domain';

export async function saveEmployee(
  stationId: string,
  input: Pick<
    Employee,
    'firstName' | 'lastName' | 'phone' | 'photoUrl' | 'skillServiceIds' | 'skillLevels' | 'schedule' | 'maxConcurrentAssignments' | 'isActive'
  > & {
    id?: string | undefined;
    status?: EmployeeStatus | undefined;
    schedule?: EmployeeSchedule | undefined;
  },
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
  const sanitizeSchedule = (s: EmployeeSchedule): EmployeeSchedule => ({
    workDays: [...new Set((s.workDays ?? []).filter((d) => Number.isInteger(d) && d >= 0 && d <= 6))].sort(
      (a, b) => a - b,
    ),
    startHour: clampInt(s.startHour ?? 0, 0, 23),
    endHour: clampInt(s.endHour ?? 24, 1, 24),
  });
  const scheduleField = input.schedule
    ? sanitizeSchedule(input.schedule)
    : input.id
      ? deleteField()
      : undefined;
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
        ...(scheduleField !== undefined ? { schedule: scheduleField } : {}),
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
        ...(scheduleField !== undefined ? { schedule: scheduleField } : {}),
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
