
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
} from 'firebase/firestore';

import { db } from './firebase';
import { Drive, UserProfile } from '../types';

// --------------------------------------------------
// CREATE DRIVE AND NOTIFY STUDENTS
// --------------------------------------------------

export async function createDriveAndNotify(
  drive: Omit<Drive, 'id'>
): Promise<string> {
  const driveRef = doc(collection(db, 'drives'));

  const driveData = {
    ...drive,
    id: driveRef.id,
    published: true,
    createdAt: serverTimestamp(),
  };

  await setDoc(driveRef, driveData);

  // Notify students about the newly published drive.
  // Notification failure does not undo drive publication.
  try {
    const usersSnapshot = await getDocs(collection(db, 'users'));

    const recipients = usersSnapshot.docs.filter(userDoc => {
      const user = userDoc.data() as UserProfile;

      return (
        userDoc.id !== drive.createdBy &&
        (
          user.role === 'student' ||
          user.roles?.includes('student')
        )
      );
    });

    for (let i = 0; i < recipients.length; i += 450) {
      const batch = writeBatch(db);

      recipients.slice(i, i + 450).forEach(student => {
        const notificationRef = doc(collection(db, 'notifications'));

        batch.set(notificationRef, {
          id: notificationRef.id,
          userId: student.id,
          driveId: driveRef.id,
          title: 'New company drive published',
          body: `${drive.companyName || 'A company'} published ${
            drive.jobTitle || 'a new opportunity'
          }.`,
          type: 'new_drive',
          read: false,
          createdBy: drive.createdBy,
          createdAt: serverTimestamp(),
        });
      });

      await batch.commit();
    }
  } catch (error) {
    console.error(
      'Drive published, but notification delivery failed:',
      error
    );
  }

  return driveRef.id;
}

// --------------------------------------------------
// DELETE DRIVE AND RELATED APPLICATIONS / ALERTS
// --------------------------------------------------

export async function deleteDriveAndRelatedData(drive: Drive) {
  const applicationSnapshot = await getDocs(
    query(
      collection(db, 'applications'),
      where('driveId', '==', drive.id)
    )
  );

  const notificationSnapshot = await getDocs(
    query(
      collection(db, 'notifications'),
      where('driveId', '==', drive.id)
    )
  );

  const refs = [
    ...applicationSnapshot.docs.map(item => item.ref),
    ...notificationSnapshot.docs.map(item => item.ref),
  ];

  for (let i = 0; i < refs.length; i += 450) {
    const batch = writeBatch(db);

    refs.slice(i, i + 450).forEach(ref => {
      batch.delete(ref);
    });

    await batch.commit();
  }

  await deleteDoc(doc(db, 'drives', drive.id));
}

// --------------------------------------------------
// WATCH PUBLISHED DRIVES
// --------------------------------------------------

export function watchDrives(
  callback: (drives: Drive[]) => void,
  onError?: (error: Error) => void
) {
  return onSnapshot(
    query(
      collection(db, 'drives'),
      where('published', '==', true)
    ),
    snapshot => {
      callback(
        snapshot.docs.map(item => item.data() as Drive)
      );
    },
    error => {
      onError?.(error);
    }
  );
}

// --------------------------------------------------
// WATCH ONLY THE LOGGED-IN STUDENT'S APPLICATIONS
// --------------------------------------------------

export function watchMyApplications(
  uid: string,
  callback: (items: any[]) => void,
  onError?: (error: Error) => void
) {
  return onSnapshot(
    query(
      collection(db, 'applications'),
      where('userId', '==', uid)
    ),
    snapshot => {
      callback(
        snapshot.docs.map(item => item.data())
      );
    },
    error => {
      onError?.(error);
    }
  );
}

// --------------------------------------------------
// APPLY TO A DRIVE
// --------------------------------------------------

export async function setApplicationStatus(
  uid: string,
  drive: Drive,
  status: string = 'Applied'
) {
  const applicationId = `${uid}_${drive.id}`;

  await setDoc(
    doc(db, 'applications', applicationId),
    {
      id: applicationId,
      userId: uid,
      driveId: drive.id,
      companyName: drive.companyName,
      jobTitle: drive.jobTitle,
      status,
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );
}

// --------------------------------------------------
// WATCH ALL APPLICATIONS (COORDINATOR)
// --------------------------------------------------

export function watchApplications(
  callback: (items: any[]) => void,
  onError?: (error: Error) => void
) {
  return onSnapshot(
    collection(db, 'applications'),
    snapshot => {
      callback(
        snapshot.docs.map(item => item.data())
      );
    },
    error => {
      onError?.(error);
    }
  );
}

// --------------------------------------------------
// UPDATE APPLICATION STATUS
// --------------------------------------------------

export async function updateApplicationStatus(
  applicationId: string,
  status: string
) {
  await updateDoc(
    doc(db, 'applications', applicationId),
    {
      status,
      updatedAt: serverTimestamp(),
    }
  );
}

// --------------------------------------------------
// WATCH STUDENT NOTIFICATIONS
// --------------------------------------------------

export function watchMyNotifications(
  uid: string,
  callback: (items: any[]) => void,
  onError?: (error: Error) => void
) {
  return onSnapshot(
    query(
      collection(db, 'notifications'),
      where('userId', '==', uid)
    ),
    snapshot => {
      const items = snapshot.docs.map(item => item.data());

      items.sort(
        (a: any, b: any) =>
          (b.createdAt?.seconds || 0) -
          (a.createdAt?.seconds || 0)
      );

      callback(items);
    },
    error => {
      onError?.(error);
    }
  );
}

// --------------------------------------------------
// MARK NOTIFICATION AS READ
// --------------------------------------------------

export async function markNotificationRead(id: string) {
  await updateDoc(
    doc(db, 'notifications', id),
    {
      read: true,
    }
  );
}
