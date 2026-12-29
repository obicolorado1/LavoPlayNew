import { type User } from 'firebase/auth';
import { collection, doc, getDoc, getDocs, limit, query, serverTimestamp, setDoc, updateDoc, where, writeBatch } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../../lib/firebase';
import { clampStr } from '../../lib/format';
import { type StationInvitation, type UserRole } from '../../types/domain';
import { logAuditEvent } from './saasAudit';

function makeInviteCode(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const rand = (len: number) =>
    Array.from(crypto.getRandomValues(new Uint8Array(len)))
      .map((b) => alphabet[b % alphabet.length])
      .join('');
  return `INV-${rand(4)}-${rand(4)}`;
}

export async function createInvitation(params: {
  stationId: string;
  stationName: string;
  email: string;
  role: Exclude<UserRole, 'OWNER'>;
  invitedBy: string;
  invitedByName: string;
  expiresInDays?: number;
}): Promise<StationInvitation> {
  const code = makeInviteCode();
  const nowMs = Date.now();
  const expiresAtMs = nowMs + (params.expiresInDays ?? 7) * 24 * 60 * 60 * 1000;
  const email = clampStr(params.email.trim().toLowerCase(), 200);

  try {
    await setDoc(doc(db, 'invitations', code), {
      code,
      stationId: params.stationId,
      stationName: clampStr(params.stationName, 120),
      email,
      role: params.role,
      status: 'PENDING',
      invitedBy: params.invitedBy,
      invitedByName: clampStr(params.invitedByName, 100),
      expiresAtMs,
      acceptedBy: '',
      createdAtMs: nowMs,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    await logAuditEvent({
      stationId: params.stationId,
      actorId: params.invitedBy,
      actorName: params.invitedByName,
      category: 'TEAM',
      action: 'INVITATION_CREATED',
      summary: `Invitation ${code} créée (${params.role}${email ? ` · ${email}` : ' · lien ouvert'})`,
    });

    return {
      id: code,
      code,
      stationId: params.stationId,
      stationName: params.stationName,
      email,
      role: params.role,
      status: 'PENDING',
      invitedBy: params.invitedBy,
      invitedByName: params.invitedByName,
      expiresAtMs,
      createdAtMs: nowMs,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `invitations/${code}`);
  }
}

export async function lookupInvitation(rawCode: string): Promise<StationInvitation | null> {
  const code = rawCode.trim().toUpperCase();
  if (!code || !/^[A-Z0-9_-]{6,40}$/.test(code)) return null;
  try {
    const snap = await getDoc(doc(db, 'invitations', code));
    if (!snap.exists()) return null;
    return { id: snap.id, ...(snap.data() as Omit<StationInvitation, 'id'>) };
  } catch {
    return null;
  }
}

export async function acceptInvitationAtomic(
  user: User,
  existingStationIds: string[],
  rawCode: string,
): Promise<{ stationId: string; stationName: string }> {
  const code = rawCode.trim().toUpperCase();
  const invRef = doc(db, 'invitations', code);
  const invSnap = await getDoc(invRef);
  if (!invSnap.exists()) {
    throw new Error("Code d'invitation introuvable.");
  }
  const inv = invSnap.data() as StationInvitation;
  if (inv.status !== 'PENDING') {
    throw new Error("Cette invitation a déjà été utilisée ou révoquée.");
  }
  if (inv.expiresAtMs && inv.expiresAtMs < Date.now()) {
    throw new Error("Cette invitation a expiré.");
  }
  const userEmail = (user.email || '').toLowerCase();
  if (inv.email && inv.email !== userEmail) {
    throw new Error(`Cette invitation est réservée à ${inv.email}.`);
  }

  const displayName = clampStr(user.displayName || userEmail.split('@')[0] || 'Collaborateur', 100);
  const nextIds = [...new Set([...existingStationIds, inv.stationId])].slice(0, 10);

  try {
    const batch = writeBatch(db);
    batch.update(invRef, {
      status: 'ACCEPTED',
      acceptedBy: user.uid,
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'stations', inv.stationId, 'members', user.uid), {
      userId: user.uid,
      displayName,
      email: clampStr(userEmail, 200),
      role: inv.role,
      status: 'ACTIVE',
      inviteCode: code,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'users', user.uid), {
      activeStationId: inv.stationId,
      stationIds: nextIds,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();

    await logAuditEvent({
      stationId: inv.stationId,
      actorId: user.uid,
      actorName: displayName,
      category: 'TEAM',
      action: 'INVITATION_ACCEPTED',
      summary: `${displayName} a rejoint la station (${inv.role}) via ${code}`,
    });

    return { stationId: inv.stationId, stationName: inv.stationName };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `invitations/${code}`);
  }
}

export async function revokeInvitation(
  stationId: string,
  code: string,
  actorId: string,
  actorName: string,
): Promise<void> {
  try {
    await updateDoc(doc(db, 'invitations', code), {
      status: 'REVOKED',
      updatedAt: serverTimestamp(),
    });
    await logAuditEvent({
      stationId,
      actorId,
      actorName,
      category: 'TEAM',
      action: 'INVITATION_REVOKED',
      summary: `Invitation ${code} révoquée`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `invitations/${code}`);
  }
}

export async function listStationInvitations(stationId: string): Promise<StationInvitation[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'invitations'), where('stationId', '==', stationId), limit(40)),
    );
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<StationInvitation, 'id'>) }))
      .sort((a, b) => (b.createdAtMs ?? 0) - (a.createdAtMs ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'invitations');
  }
}
