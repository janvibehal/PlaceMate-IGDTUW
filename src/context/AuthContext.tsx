
import React, {
  createContext,
  useContext,
  useEffect,
  useState,
} from 'react';

import { onAuthStateChanged, User } from 'firebase/auth';
import { doc, getDoc, onSnapshot } from 'firebase/firestore';

import { auth, db } from '../lib/firebase';
import { UserProfile } from '../types';

type Ctx = {
  firebaseUser: User | null;
  profile: UserProfile | null;
  loading: boolean;
  profileError: string | null;
  registrationInProgress: boolean;
  setRegistrationInProgress: (value: boolean) => void;
  refresh: () => Promise<void>;
};

const Context = createContext<Ctx>({
  firebaseUser: null,
  profile: null,
  loading: true,
  profileError: null,
  registrationInProgress: false,
  setRegistrationInProgress: () => {},
  refresh: async () => {},
});

export function AuthProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [profileError, setProfileError] = useState<string | null>(null);

  const [registrationInProgress, setRegistrationInProgress] =
    useState(false);

  useEffect(() => {
    let stopProfile: (() => void) | undefined;

    const stopAuth = onAuthStateChanged(auth, user => {
      setFirebaseUser(user);

      if (stopProfile) {
        stopProfile();
        stopProfile = undefined;
      }

      setProfile(null);
      setProfileError(null);
      setLoading(true);

      if (!user) {
        setLoading(false);
        return;
      }

      stopProfile = onSnapshot(
        doc(db, 'users', user.uid),

        snapshot => {
          setProfile(
            snapshot.exists()
              ? (snapshot.data() as UserProfile)
              : null
          );

          setProfileError(null);
          setLoading(false);
        },

        error => {
          console.error('Could not load profile:', error);

          setProfile(null);
          setProfileError(error.message);
          setLoading(false);
        }
      );
    });

    return () => {
      stopAuth();

      if (stopProfile) {
        stopProfile();
      }
    };
  }, []);

  const refresh = async () => {
    const user = auth.currentUser;

    if (!user) return;

    try {
      setProfileError(null);

      const snapshot = await getDoc(doc(db, 'users', user.uid));

      setProfile(
        snapshot.exists()
          ? (snapshot.data() as UserProfile)
          : null
      );
    } catch (error: any) {
      console.error('Could not refresh profile:', error);
      setProfileError(error.message || 'Could not load your profile.');
      throw error;
    }
  };

  return (
    <Context.Provider
      value={{
        firebaseUser,
        profile,
        loading,
        profileError,
        registrationInProgress,
        setRegistrationInProgress,
        refresh,
      }}
    >
      {children}
    </Context.Provider>
  );
}

export const useAuth = () => useContext(Context);
