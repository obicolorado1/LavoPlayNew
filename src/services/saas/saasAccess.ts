import { doc, getDoc, serverTimestamp, updateDoc } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../../lib/firebase';
import { type Station, type StationMember, type UserRole } from '../../types/domain';
import { logAuditEvent } from './saasAudit';

export async function fetchUserStations(stationIds: string[]): Promise<Station[]> {
  const unique = [...new Set(stationIds.filter(Boolean))].slice(0, 10);
  if (unique.length === 0) return [];
  const results = await Promise.all(
    unique.map(async (id) => {
      try {
        const snap = await getDoc(doc(db, 'stations', id));
        if (!snap.exists()) return null;
        return { id: snap.id, ...(snap.data() as Omit<Station, 'id'>) };
      } catch {
        return null;
      }
    }),
  );
  return results.filter((s): s is Station => s !== null);
}

export async function setActiveStationRemote(uid: string, stationId: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'users', uid), {
      activeStationId: stationId,
      updatedAt: serverTimestamp(),
    });
  } catch {
    // Non-blocking while offline
  }
}

export async function updateMemberRoleStatus(params: {
  stationId: string;
  member: StationMember;
  role: UserRole;
  status: 'ACTIVE' | 'INACTIVE';
  actorId: string;
  actorName: string;
}): Promise<void> {
  try {
    await updateDoc(doc(db, 'stations', params.stationId, 'members', params.member.id), {
      role: params.role,
      status: params.status,
      updatedAt: serverTimestamp(),
    });
    await logAuditEvent({
      stationId: params.stationId,
      actorId: params.actorId,
      actorName: params.actorName,
      category: 'SECURITY',
      action: 'MEMBER_UPDATED',
      summary: `${params.member.displayName} → ${params.role} (${params.status})`,
    });
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.UPDATE,
      `stations/${params.stationId}/members/${params.member.id}`,
    );
  }
}
