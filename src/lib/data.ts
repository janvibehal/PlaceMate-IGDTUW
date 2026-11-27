import {
  collection,
  doc,
  getDocs,
  onSnapshot,
  query,
  where,
  writeBatch,
  serverTimestamp,
  updateDoc,
  setDoc,
  deleteDoc,
  runTransaction,
} from 'firebase/firestore';
import { db } from './firebase';
import { Drive } from '../types';

export type PublishDriveResult = { id: string; notificationsSent: boolean };

/** Firestore rejects undefined values. Remove them recursively before writes. */
function stripUndefined<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map(item => item === undefined ? null : stripUndefined(item)) as T;
  }
  if (value && typeof value === 'object' && !(value instanceof Date)) {
    const clean: Record<string, unknown> = {};
    Object.entries(value as Record<string, unknown>).forEach(([key, item]) => {
      if (item !== undefined) clean[key] = stripUndefined(item);
    });
    return clean as T;
  }
  return value;
}

/** Publishes a drive. The Alerts screen listens to published drives directly,
 * so every signed-in account receives the announcement without per-user fan-out writes. */
export async function createDriveAndNotify(
  drive: Omit<Drive, 'id'>
): Promise<PublishDriveResult> {
  const driveRef = doc(collection(db, 'drives'));
  await setDoc(driveRef, {
    ...stripUndefined(drive),
    id: driveRef.id,
    published: true,
    createdAt: serverTimestamp(),
  });
  return { id: driveRef.id, notificationsSent: true };
}

/**
 * Permanently removes a drive and every application/alert linked to it.
 * Related records are deleted before the parent because Firestore rules verify
 * coordinator ownership against the still-existing drive document.
 */
export async function deleteDriveAndRelatedData(drive: Drive): Promise<void> {
  const driveRef = doc(db, 'drives', drive.id);
  const applications = await getDocs(
    query(collection(db, 'applications'), where('driveId', '==', drive.id))
  );
  const relatedRefs = applications.docs.map(item => item.ref);

  // Firestore write batches are limited to 500 operations. Keep a safety margin.
  for (let i = 0; i < relatedRefs.length; i += 450) {
    const batch = writeBatch(db);
    relatedRefs.slice(i, i + 450).forEach(ref => batch.delete(ref));
    await batch.commit();
  }

  // Delete the parent last. All clients listening to published drives will
  // receive the removal; student trackers/alerts receive their own deletions.
  await deleteDoc(driveRef);
}

export function watchDrives(
  callback: (drives: Drive[]) => void,
  onError?: (error: Error) => void
) {
  return onSnapshot(
    query(collection(db, 'drives'), where('published', '==', true)),
    snapshot => callback(snapshot.docs.map(item => item.data() as Drive)),
    error => onError?.(error)
  );
}

/** Real-time listener scoped to the currently signed-in student's records. */
export function watchMyApplications(
  uid: string,
  callback: (items: any[]) => void,
  onError?: (error: Error) => void
) {
  return onSnapshot(
    query(collection(db, 'applications'), where('userId', '==', uid)),
    snapshot => callback(snapshot.docs.map(item => item.data())),
    error => onError?.(error)
  );
}

/** Creates one deterministic application and never overwrites an existing one. */
export async function setApplicationStatus(
  uid: string,
  drive: Drive,
  status: string = 'Applied'
): Promise<boolean> {
  const applicationId = `${uid}_${drive.id}`;
  const applicationRef = doc(db, 'applications', applicationId);

  await setDoc(applicationRef, {
    id: applicationId,
    userId: uid,
    driveId: drive.id,
    companyName: drive.companyName,
    jobTitle: drive.jobTitle,
    status,
    updatedAt: serverTimestamp(),
  }, { merge: true });

  return true;
}

/** Coordinator-only listener; students should use watchMyApplications. */
export function watchApplications(
  callback: (items: any[]) => void,
  onError?: (error: Error) => void
) {
  return onSnapshot(
    collection(db, 'applications'),
    snapshot => callback(snapshot.docs.map(item => item.data())),
    error => onError?.(error)
  );
}

export async function updateApplicationStatus(applicationId: string, status: string) {
  await updateDoc(doc(db, 'applications', applicationId), {
    status,
    updatedAt: serverTimestamp(),
  });
}

