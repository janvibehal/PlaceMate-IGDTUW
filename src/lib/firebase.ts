import { initializeApp, getApps } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import { getFunctions } from 'firebase/functions';

const firebaseConfig = {
  apiKey: "AIzaSyCOpPt5ctDWhE-QESpQlRYXw0pkJG9ZmCo",
  authDomain: "placemate-igdtuw.firebaseapp.com",
  projectId: "placemate-igdtuw",
  storageBucket: "placemate-igdtuw.firebasestorage.app",
  messagingSenderId: "247848057937",
  appId: "1:247848057937:web:8d8716b8096a4752c58c70"
};
const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);
export const functions = getFunctions(app,'asia-south1');
export const firebaseConfigured = true;
