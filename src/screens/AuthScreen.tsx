
import React, { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Text,
  TouchableOpacity,
  View,
  Image,
  ScrollView,
} from 'react-native';

import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';

import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendEmailVerification,
  signOut,
  reload,
} from 'firebase/auth';

import {
  doc,
  getDoc,
  setDoc,
  serverTimestamp,
} from 'firebase/firestore';

import { auth, db } from '../lib/firebase';
import { useAuth } from '../context/AuthContext';

import {
  Btn,
  Field,
  Heading,
  Page,
  Pill,
  C,
} from '../components/UI';

const COLLEGE_DOMAIN = 'igdtuw.ac.in';

const BRANCHES = [
  'CSE',
  'CSAI',
  'ECE',
  'ECAI',
  'IT',
  'AIML',
  'MAE',
  'MAC',
];

type RegistrationDetails = {
  name: string;
  email: string;
  enrollmentNo: string;
  branch: string;
  graduationYear: number;
  currentYear: 3 | 4;
};

type Mode = 'login' | 'register' | 'complete';

export default function AuthScreen() {
  const [mode, setMode] = useState<Mode>('login');
  const scrollViewRef = useRef<ScrollView | null>(null);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [name, setName] = useState('');
  const [enrollment, setEnrollment] = useState('');
  const [branch, setBranch] = useState('');
  const [year, setYear] = useState<'3' | '4' | ''>('');
  const [grad, setGrad] = useState('');

  const [busy, setBusy] = useState(false);

  const [feedback, setFeedback] = useState<{
    kind: 'success' | 'error';
    text: string;
  } | null>(null);

  const {
    refresh,
    setRegistrationInProgress,
  } = useAuth();

  // Bring the signup confirmation into view after verification email is sent.
  // This runs after the success banner has rendered.
  useEffect(() => {
    if (
      mode === 'register' &&
      feedback?.kind === 'success' &&
      feedback.text.startsWith('Verification email sent!')
    ) {
      requestAnimationFrame(() => {
        scrollViewRef.current?.scrollTo({ y: 0, animated: true });
      });
    }
  }, [feedback, mode]);

  // ------------------------------------
  // VALIDATE REGISTRATION DETAILS
  // ------------------------------------

  const getRegistrationDetails = (): RegistrationDetails => {
    if (!name.trim()) {
      throw new Error('Please enter your full name.');
    }

    if (!enrollment.trim()) {
      throw new Error('Please enter your enrollment number.');
    }

    if (!branch) {
      throw new Error('Please select your branch.');
    }

    if (!year) {
      throw new Error('Please select your current year.');
    }

    if (!grad.trim()) {
      throw new Error('Please enter your graduation year.');
    }

    if (!/^20\d{2}$/.test(grad.trim())) {
      throw new Error(
        'Enter a valid graduation year, for example 2027.'
      );
    }

    return {
      name: name.trim(),
      email: email.trim().toLowerCase(),
      enrollmentNo: enrollment.trim(),
      branch,
      graduationYear: Number(grad),
      currentYear: Number(year) as 3 | 4,
    };
  };

  // ------------------------------------
  // CREATE STUDENT PROFILE
  // ------------------------------------

  const createStudentProfile = async (
    uid: string,
    details: RegistrationDetails
  ) => {
    const userRef = doc(db, 'users', uid);
    const existing = await getDoc(userRef);

    if (existing.exists()) {
      return;
    }

    await setDoc(userRef, {
      uid,
      ...details,
      role: 'student',
      roles: ['student'],
      coordinatorApproved: false,
      coordinatorRequestStatus: 'none',
      semesters: [],
      activeBacklogs: 0,
      deadBacklogs: 0,
      cgpa: 0,
      profileComplete: false,
      createdAt: serverTimestamp(),
    });
  };

  // ------------------------------------
  // SWITCH TO LOGIN
  // ------------------------------------

  const switchToLogin = async () => {
    setFeedback(null);
    setMode('login');
    setPassword('');
    setConfirmPassword('');
    setShowPassword(false);
    setShowConfirmPassword(false);

    setRegistrationInProgress(false);

    if (auth.currentUser) {
      try {
        await signOut(auth);
      } catch (error) {
        console.error('Sign out failed:', error);
      }
    }
  };

  // ------------------------------------
  // SUBMIT
  // ------------------------------------

  const submit = async () => {
    try {
      setBusy(true);
      setFeedback(null);

      const clean = email.trim().toLowerCase();

      // Email validation
      if (!clean) {
        throw new Error('Please enter your college email.');
      }

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) {
        throw new Error('Please enter a valid email address.');
      }

      if (!clean.endsWith('@' + COLLEGE_DOMAIN)) {
        throw new Error(
          'Use your @igdtuw.ac.in college email address.'
        );
      }

      // Password validation
      if (mode !== 'complete' && !password) {
        throw new Error('Please enter your password.');
      }

      if (mode !== 'complete' && password.length < 6) {
        throw new Error(
          'Password must contain at least 6 characters.'
        );
      }

      // ------------------------------------
      // SIGNUP
      // ------------------------------------

      if (mode === 'register') {
        // Validate all registration fields BEFORE
        // creating the Firebase Authentication account.
        const details = getRegistrationDetails();

        if (!confirmPassword) {
          throw new Error('Please confirm your password.');
        }

        if (password !== confirmPassword) {
          throw new Error('Passwords do not match.');
        }

        setRegistrationInProgress(true);

        const credential =
          await createUserWithEmailAndPassword(
            auth,
            clean,
            password
          );

        // Save registration details locally until verification.
        await AsyncStorage.setItem(
          `placemate_pending_${credential.user.uid}`,
          JSON.stringify(details)
        );

        // Send verification email only during signup.
        await sendEmailVerification(credential.user);

        // Keep registration screen visible.
        // Do not switch automatically to login.
        setPassword('');
        setConfirmPassword('');
        setShowPassword(false);
        setShowConfirmPassword(false);

        setFeedback({
          kind: 'success',
          text:
            'Verification email sent! Please verify your email before signing in.',
        });

        return;
      }

      // ------------------------------------
      // LOGIN
      // ------------------------------------

      if (mode === 'login') {
        let user = auth.currentUser;

        // Reuse an existing signed-in user only if
        // the email matches. Otherwise sign in normally.
        if (!user || user.email?.toLowerCase() !== clean) {
          const credential =
            await signInWithEmailAndPassword(
              auth,
              clean,
              password
            );

          user = credential.user;
        }

        // Refresh email verification status.
        await reload(user);

        if (!user.emailVerified) {
          await signOut(auth);

          throw new Error(
            'Your email is not verified yet. Please open the verification link sent during signup, then sign in again.'
          );
        }

        const userRef = doc(db, 'users', user.uid);
        const snapshot = await getDoc(userRef);

        // Existing student profile.
        if (snapshot.exists()) {
          setRegistrationInProgress(false);
          await refresh();
          return;
        }

        // Recover registration details from this device.
        const pending = await AsyncStorage.getItem(
          `placemate_pending_${user.uid}`
        );

        if (pending) {
          const details = JSON.parse(
            pending
          ) as RegistrationDetails;

          await createStudentProfile(user.uid, details);

          await AsyncStorage.removeItem(
            `placemate_pending_${user.uid}`
          );

          setRegistrationInProgress(false);
          await refresh();
          return;
        }

        // Missing Firestore profile and local details.
        setName('');
        setEnrollment('');
        setBranch('');
        setYear('');
        setGrad('');
        setConfirmPassword('');

        setMode('complete');

        setFeedback({
          kind: 'success',
          text:
            'Your email is verified, but your student profile is missing. Please complete your details below to finish setting up your account.',
        });

        return;
      }

      // ------------------------------------
      // COMPLETE MISSING PROFILE
      // ------------------------------------

      if (mode === 'complete') {
        const user = auth.currentUser;

        if (!user) {
          throw new Error(
            'Please sign in again using your verified college email.'
          );
        }

        await reload(user);

        if (!user.emailVerified) {
          throw new Error(
            'Please verify your college email before completing your profile.'
          );
        }

        const details = getRegistrationDetails();

        await createStudentProfile(user.uid, details);

        await AsyncStorage.removeItem(
          `placemate_pending_${user.uid}`
        );

        setRegistrationInProgress(false);
        await refresh();
      }
    } catch (error: any) {
      const message =
        error.message ||
        'Something went wrong. Please try again.';

      setFeedback({
        kind: 'error',
        text: message,
      });

      Alert.alert('PlaceMate', message);

      // Release the registration lock only if
      // Firebase account creation did not happen.
      if (mode === 'register' && !auth.currentUser) {
        setRegistrationInProgress(false);
      }
    } finally {
      setBusy(false);
    }
  };

  // ------------------------------------
  // BRANCH / YEAR CHIP
  // ------------------------------------

  const chip = (
    key: string,
    label: string,
    selected: boolean,
    onPress: () => void
  ) => (
    <TouchableOpacity
      key={key}
      onPress={onPress}
      activeOpacity={0.75}
      style={{
        paddingVertical: 10,
        paddingHorizontal: 14,
        borderRadius: 14,
        backgroundColor: selected ? C.blue : '#EEF2EE',
        marginRight: 8,
        marginBottom: 8,
      }}
    >
      <Text
        style={{
          fontWeight: '700',
          color: selected ? C.white : C.navy,
        }}
      >
        {label}
      </Text>
    </TouchableOpacity>
  );

  const isRegistration =
    mode === 'register' || mode === 'complete';

  // ------------------------------------
  // UI
  // ------------------------------------

  return (
    <Page scrollRef={ref => { scrollViewRef.current = ref; }}>
      <View
        style={{
          marginTop: 22,
          marginBottom: 28,
          alignItems: 'flex-start',
        }}
      >
        <Image
          source={require('../../logo.png')}
          style={{
            width: 76,
            height: 76,
            resizeMode: 'contain',
            marginBottom: 14,
          }}
        />

        <Pill text="IGDTUW · CAMPUS PLACEMENT COMPANION" />

        <Text
          style={{
            fontSize: 39,
            fontWeight: '800',
            letterSpacing: -1.3,
            color: C.navy,
            marginTop: 13,
          }}
        >
          PlaceMate.
        </Text>

        <Text
          style={{
            color: C.muted,
            fontSize: 15,
            marginTop: 5,
          }}
        >
          Your campus placements, thoughtfully organised.
        </Text>
      </View>

      <Heading
        sub={
          mode === 'login'
            ? 'Sign in to continue to your placement space.'
            : mode === 'register'
              ? 'Use your IGDTUW email to create a student account.'
              : 'Complete your student details to finish setting up your account.'
        }
      >
        {mode === 'login'
          ? 'Welcome back'
          : mode === 'register'
            ? 'Create your account'
            : 'Complete your profile'}
      </Heading>

      {feedback && (
        <View
          style={{
            backgroundColor:
              feedback.kind === 'success'
                ? '#EAF7EE'
                : '#FFF0EF',
            borderWidth: 1,
            borderColor:
              feedback.kind === 'success'
                ? '#B9E3C5'
                : '#F2C5C1',
            padding: 13,
            borderRadius: 13,
            marginBottom: 14,
          }}
        >
          <Text
            style={{
              color:
                feedback.kind === 'success'
                  ? C.green
                  : C.red,
              fontWeight: '700',
              lineHeight: 20,
            }}
          >
            {feedback.kind === 'success' ? '✓ ' : ''}
            {feedback.text}
          </Text>
        </View>
      )}

      {/* STUDENT REGISTRATION FIELDS */}

      {isRegistration && (
        <>
          <Field
            label="Full name *"
            value={name}
            onChangeText={setName}
          />

          <Field
            label="Enrollment number *"
            value={enrollment}
            onChangeText={setEnrollment}
          />

          <Text
            style={{
              fontWeight: '700',
              color: C.navy,
              marginBottom: 8,
            }}
          >
            Branch *
          </Text>

          <View
            style={{
              flexDirection: 'row',
              flexWrap: 'wrap',
              marginBottom: 12,
            }}
          >
            {BRANCHES.map(b =>
              chip(
                b,
                b,
                branch === b,
                () => setBranch(b)
              )
            )}
          </View>

          <Text
            style={{
              fontWeight: '700',
              color: C.navy,
              marginBottom: 8,
            }}
          >
            Current year *
          </Text>

          <View
            style={{
              flexDirection: 'row',
              marginBottom: 12,
            }}
          >
            {(['3', '4'] as const).map(v =>
              chip(
                v,
                v === '3' ? '3rd year' : '4th year',
                year === v,
                () => setYear(v)
              )
            )}
          </View>

          <Field
            label="Graduation year *"
            value={grad}
            onChangeText={setGrad}
            keyboardType="numeric"
            placeholder="e.g. 2027"
          />
        </>
      )}

      <Field
        label="College email *"
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
      />

      {/* PASSWORD WITH EYE ICON */}

      {mode !== 'complete' && (
        <View style={{ position: 'relative' }}>
          <Field
            label="Password *"
            value={password}
            onChangeText={setPassword}
            secureTextEntry={!showPassword}
          />

          <TouchableOpacity
            onPress={() => setShowPassword(value => !value)}
            activeOpacity={0.7}
            style={{
              position: 'absolute',
              right: 12,
              top: 34,
              padding: 8,
              zIndex: 2,
            }}
          >
            <Ionicons
              name={
                showPassword
                  ? 'eye-outline'
                  : 'eye-off-outline'
              }
              size={21}
              color={C.muted}
            />
          </TouchableOpacity>
        </View>
      )}

      {/* CONFIRM PASSWORD WITH EYE ICON */}

      {mode === 'register' && (
        <View style={{ position: 'relative' }}>
          <Field
            label="Confirm password *"
            value={confirmPassword}
            onChangeText={setConfirmPassword}
            secureTextEntry={!showConfirmPassword}
          />

          <TouchableOpacity
            onPress={() =>
              setShowConfirmPassword(value => !value)
            }
            activeOpacity={0.7}
            style={{
              position: 'absolute',
              right: 12,
              top: 34,
              padding: 8,
              zIndex: 2,
            }}
          >
            <Ionicons
              name={
                showConfirmPassword
                  ? 'eye-outline'
                  : 'eye-off-outline'
              }
              size={21}
              color={C.muted}
            />
          </TouchableOpacity>
        </View>
      )}

      <Btn
        title={
          busy
            ? 'Please wait…'
            : mode === 'login'
              ? 'Sign in'
              : mode === 'register'
                ? 'Create student account'
                : 'Save student profile'
        }
        onPress={submit}
        disabled={busy}
      />

      {mode !== 'complete' && (
        <TouchableOpacity
          onPress={() => {
            if (mode === 'login') {
              setFeedback(null);
              setMode('register');
              setConfirmPassword('');
              setShowPassword(false);
              setShowConfirmPassword(false);
            } else {
              switchToLogin();
            }
          }}
          style={{
            padding: 18,
            alignItems: 'center',
          }}
        >
          <Text
            style={{
              color: C.blue,
              fontWeight: '700',
            }}
          >
            {mode === 'login'
              ? 'New to PlaceMate? Create a student account'
              : 'Already registered? Sign in'}
          </Text>
        </TouchableOpacity>
      )}

      {mode === 'complete' && (
        <TouchableOpacity
          onPress={async () => {
            await signOut(auth);

            setRegistrationInProgress(false);
            setMode('login');
            setPassword('');
            setConfirmPassword('');
            setFeedback(null);
          }}
          style={{
            padding: 18,
            alignItems: 'center',
          }}
        >
          <Text
            style={{
              color: C.blue,
              fontWeight: '700',
            }}
          >
            Sign out
          </Text>
        </TouchableOpacity>
      )}
    </Page>
  );
}
