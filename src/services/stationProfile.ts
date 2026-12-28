import { type User } from 'firebase/auth';
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { clampStr } from '../lib/format';
import { type UserProfile } from '../types/domain';

export async function syncUserProfile(user: User): Promise<UserProfile> {
  const userRef = doc(db, 'users', user.uid);
  const privRef = doc(db, 'users', user.uid, 'private', 'info');

  try {
    const snap = await getDoc(userRef);
    const displayName = clampStr(user.displayName || user.email?.split('@')[0] || 'Utilisateur', 100);
    const photoUrl = user.photoURL ? clampStr(user.photoURL, 500) : '';

    let profile: UserProfile;
    if (!snap.exists()) {
      await setDoc(userRef, {
        displayName,
        photoUrl,
        activeStationId: '',
        stationIds: [],
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      profile = { uid: user.uid, displayName, photoUrl, activeStationId: '', stationIds: [] };
    } else {
      const data = snap.data();
      profile = {
        uid: user.uid,
        displayName: (data.displayName as string) || displayName,
        photoUrl: (data.photoUrl as string) || photoUrl,
        activeStationId: (data.activeStationId as string) || '',
        stationIds: Array.isArray(data.stationIds) ? (data.stationIds as string[]) : [],
      };
    }

    if (user.email) {
      await setDoc(privRef, {
        email: clampStr(user.email, 200),
        updatedAt: serverTimestamp(),
      });
    }

    return profile;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${user.uid}`);
  }
}
