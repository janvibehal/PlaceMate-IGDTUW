import { collection, doc, getDocs, onSnapshot, orderBy, query, where, writeBatch, serverTimestamp, updateDoc, addDoc } from 'firebase/firestore';
import { db } from './firebase';
import { Drive, UserProfile } from '../types';
import { isEligible } from './helpers';
export async function createDriveAndNotify(drive: Omit<Drive,'id'>) {
  const ref = doc(collection(db,'drives'));
  const driveData = { ...drive, id: ref.id, createdAt: serverTimestamp() };
  await (await import('firebase/firestore')).setDoc(ref, driveData);
  const students = await getDocs(query(collection(db,'users'), where('profileComplete','==',true)));
  const batch = writeBatch(db);
  students.docs.forEach(s => {
    const user = s.data() as UserProfile;
    if (user.uid !== drive.createdBy && isEligible(user, driveData as Drive).eligible) {
      const n = doc(collection(db,'notifications'));
      batch.set(n,{id:n.id,userId:user.uid,driveId:ref.id,title:`You're eligible for ${drive.companyName}`,body:`${drive.jobTitle} — apply by ${drive.deadline}`,read:false,createdAt:serverTimestamp()});
    }
  });
  await batch.commit();
  return ref.id;
}
export function watchDrives(callback:(drives:Drive[])=>void) {
  return onSnapshot(query(collection(db,'drives'),where('published','==',true)),snap=>callback(snap.docs.map(d=>d.data() as Drive)));
}
export function watchMyNotifications(uid:string, callback:(items:any[])=>void) {
  return onSnapshot(query(collection(db,'notifications'),where('userId','==',uid)),snap=>callback(snap.docs.map(d=>d.data()).sort((a:any,b:any)=>(b.createdAt?.seconds||0)-(a.createdAt?.seconds||0))));
}
export async function setApplicationStatus(uid:string, drive:Drive, status:string) {
  const ref = doc(db,'applications',`${uid}_${drive.id}`);
  await (await import('firebase/firestore')).setDoc(ref,{id:`${uid}_${drive.id}`,userId:uid,driveId:drive.id,companyName:drive.companyName,jobTitle:drive.jobTitle,status,updatedAt:serverTimestamp()},{merge:true});
}
export function watchApplications(callback:(items:any[])=>void) {
  return onSnapshot(collection(db,'applications'),snap=>callback(snap.docs.map(d=>d.data())));
}
export async function updateApplicationStatus(applicationId:string,status:string) {
  await updateDoc(doc(db,'applications',applicationId),{status,updatedAt:serverTimestamp()});
}
export async function markNotificationRead(id:string) { await updateDoc(doc(db,'notifications',id),{read:true}); }
