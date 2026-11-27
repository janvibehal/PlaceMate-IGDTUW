import { initializeApp, getApps } from 'firebase/app';
import {
  initializeAuth,
  getAuth,
  type Auth,
} from 'firebase/auth';
import * as FirebaseAuth from 'firebase/auth';

import AsyncStorage from '@react-native-async-storage/async-storage';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';

const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
};

const missingConfig = Object.entries(firebaseConfig)
  .filter(([, value]) => !value)
  .map(([key]) => key);

if (missingConfig.length > 0) {
  throw new Error(
    `Missing Firebase configuration: ${missingConfig.join(', ')}`
  );
}

const app = getApps().length
  ? getApps()[0]
  : initializeApp(firebaseConfig);

// Firebase 12 exposes this function in its React Native runtime bundle.
// Its general TypeScript declarations currently omit the named export.
const getReactNativePersistence = (FirebaseAuth as any)
  .getReactNativePersistence as (
    storage: typeof AsyncStorage
  ) => any;

if (typeof getReactNativePersistence !== 'function') {
  throw new Error(
    'Firebase React Native persistence is unavailable.'
  );
}

let nativeAuth: Auth;

try {
  nativeAuth = initializeAuth(app, {
    persistence: getReactNativePersistence(AsyncStorage),
  });
} catch (error: any) {
  if (error.code !== 'auth/already-initialized') {
    throw error;
  }

  nativeAuth = getAuth(app);
}

export const auth = nativeAuth;
export const db = getFirestore(app);
export const storage = getStorage(app);
export const firebaseConfigured = true;