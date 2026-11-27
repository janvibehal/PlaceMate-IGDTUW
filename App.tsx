
import React, { useEffect, useState } from 'react';
import {
  SafeAreaProvider,
  SafeAreaView,
} from 'react-native-safe-area-context';
import {
  Text,
  TouchableOpacity,
  View,
  Image,
  Platform,
} from 'react-native';

import AsyncStorage from '@react-native-async-storage/async-storage';
import { signOut } from 'firebase/auth';
import { StatusBar as ExpoStatusBar } from 'expo-status-bar';

import { AuthProvider, useAuth } from './src/context/AuthContext';
import { auth } from './src/lib/firebase';
import { watchDrives } from './src/lib/data';
import { Drive } from './src/types';

import AuthScreen from './src/screens/AuthScreen';
import ProfileScreen from './src/screens/ProfileScreen';
import CompaniesScreen from './src/screens/CompaniesScreen';
import CoordinatorScreen from './src/screens/CoordinatorScreen';
import TrackerScreen from './src/screens/TrackerScreen';
import NotificationsScreen from './src/screens/NotificationsScreen';

import { Loading, C } from './src/components/UI';

function getProfileCompletion(profile: any) {
  if (!profile) {
    return {
      percentage: 0,
      missing: ['Profile details'],
    };
  }

  const missing: string[] = [];

  // Personal details
  if (!profile.name?.trim()) missing.push('Full name');
  if (!profile.enrollmentNo?.trim()) missing.push('Enrollment number');
  if (!profile.email?.trim()) missing.push('College email');
  if (!profile.branch?.trim()) missing.push('Branch');

  if (
    profile.graduationYear === undefined ||
    profile.graduationYear === null ||
    profile.graduationYear === ''
  ) {
    missing.push('Graduation year');
  }

  const currentYear = Number(profile.currentYear);

  if (![3, 4].includes(currentYear)) {
    missing.push('Current academic year');
  }

  // Backlog details: zero is valid.
  const validBacklog = (value: any) =>
    value !== undefined &&
    value !== null &&
    value !== '' &&
    Number.isInteger(Number(value)) &&
    Number(value) >= 0;

  if (!validBacklog(profile.activeBacklogs)) {
    missing.push('Active backlogs');
  }

  if (!validBacklog(profile.deadBacklogs)) {
    missing.push('Dead backlogs');
  }

  // Required semester results.
  const maxSemester =
    currentYear === 3 ? 5 : currentYear === 4 ? 7 : 0;

  const semesters = Array.isArray(profile.semesters)
    ? profile.semesters
    : [];

  for (let semester = 1; semester <= maxSemester; semester++) {
    const record = semesters.find(
      (item: any) => Number(item.semester) === semester
    );

    if (!record) {
      missing.push(`Semester ${semester} SGPA and credits`);
      continue;
    }

    const sgpa = Number(record.sgpa);
    const credits = Number(record.credits);

    const validSgpa =
      record.sgpa !== null &&
      record.sgpa !== undefined &&
      record.sgpa !== '' &&
      Number.isFinite(sgpa) &&
      sgpa >= 0 &&
      sgpa <= 10;

    const validCredits =
      record.credits !== null &&
      record.credits !== undefined &&
      record.credits !== '' &&
      Number.isFinite(credits) &&
      credits > 0;

    if (!validSgpa || !validCredits) {
      missing.push(`Semester ${semester} SGPA and credits`);
    }
  }

  // 6 personal fields + 2 backlog fields + 2 fields per required semester.
  const totalFields = 8 + maxSemester * 2;
  const completedFields = totalFields - missing.length;

  const percentage =
    totalFields > 0
      ? Math.round((completedFields / totalFields) * 100)
      : 0;

  return {
    percentage,
    missing,
  };
}

function Main() {
  const {
    firebaseUser,
    profile,
    loading,
    profileError,
    registrationInProgress,
    refresh,
  } = useAuth();

  const [tab, setTab] = useState('Companies');
  const [drives, setDrives] = useState<Drive[]>([]);
  const [seenIds, setSeenIds] = useState<string[]>([]);
  const [seenLoaded, setSeenLoaded] = useState(false);
  const [reminderDismissed, setReminderDismissed] = useState(false);

  const storageKey = firebaseUser
    ? `placemate_seen_drives_${firebaseUser.uid}`
    : null;

  const completion = profile
    ? getProfileCompletion(profile)
    : null;

  const profileIncomplete =
    !!completion && completion.percentage < 90;

  // Reset dismissal when the signed-in account changes.
  useEffect(() => {
    setReminderDismissed(false);
  }, [firebaseUser?.uid]);

  // Load read announcements separately for each account.
  useEffect(() => {
    let active = true;

    setSeenIds([]);
    setSeenLoaded(false);
    setDrives([]);

    if (!storageKey) return;

    AsyncStorage.getItem(storageKey)
      .then(value => {
        if (active) {
          setSeenIds(value ? JSON.parse(value) : []);
          setSeenLoaded(true);
        }
      })
      .catch(error => {
        console.error('Could not load read alerts:', error);

        if (active) {
          setSeenLoaded(true);
        }
      });

    return () => {
      active = false;
    };
  }, [storageKey]);

  // Listen to published drives in real time.
  useEffect(() => {
    if (!firebaseUser) return;

    return watchDrives(
      items => setDrives(items),
      error => console.error('Drive notification listener:', error)
    );
  }, [firebaseUser?.uid]);

  const unreadCount = seenLoaded
    ? drives.filter(d => !seenIds.includes(d.id)).length
    : 0;

  // Opening Alerts marks currently visible announcements as read.
  const openAlerts = async () => {
    setTab('Alerts');

    const currentIds = drives.map(d => d.id);

    const updatedIds = Array.from(
      new Set([...seenIds, ...currentIds])
    );

    setSeenIds(updatedIds);

    if (storageKey) {
      try {
        await AsyncStorage.setItem(
          storageKey,
          JSON.stringify(updatedIds)
        );
      } catch (error) {
        console.error('Could not save read alerts:', error);
      }
    }
  };

  // If a new drive arrives while Alerts is open, mark it read.
  useEffect(() => {
    if (tab !== 'Alerts' || !seenLoaded || !storageKey) return;

    const updatedIds = Array.from(
      new Set([...seenIds, ...drives.map(d => d.id)])
    );

    if (updatedIds.length !== seenIds.length) {
      setSeenIds(updatedIds);

      AsyncStorage.setItem(
        storageKey,
        JSON.stringify(updatedIds)
      ).catch(error =>
        console.error('Could not update read alerts:', error)
      );
    }
  }, [tab, drives, seenLoaded, storageKey, seenIds]);

  // Keep AuthScreen mounted while registration is in progress.
  if (registrationInProgress) {
    return <AuthScreen />;
  }

  if (loading) {
    return <Loading />;
  }

  if (!firebaseUser) {
    return <AuthScreen />;
  }

  if (!firebaseUser.emailVerified) {
    return <AuthScreen />;
  }

  // Profile listener failed.
  if (profileError) {
    return (
      <SafeAreaView
        style={{
          flex: 1,
          backgroundColor: '#F7F8F7',
          justifyContent: 'center',
          padding: 28,
        }}
      >
        <Text
          style={{
            fontSize: 21,
            fontWeight: '800',
            color: C.navy,
            marginBottom: 10,
          }}
        >
          Unable to load your profile
        </Text>

        <Text
          style={{
            fontSize: 14,
            lineHeight: 21,
            color: C.muted,
            marginBottom: 20,
          }}
        >
          {profileError}
        </Text>

        <TouchableOpacity
          onPress={refresh}
          activeOpacity={0.75}
          style={{
            backgroundColor: C.blue,
            paddingVertical: 13,
            paddingHorizontal: 18,
            borderRadius: 10,
            alignSelf: 'flex-start',
          }}
        >
          <Text style={{ color: '#FFFFFF', fontWeight: '700' }}>
            Try again
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={async () => {
            await signOut(auth);
          }}
          activeOpacity={0.75}
          style={{
            paddingVertical: 13,
            paddingHorizontal: 4,
            alignSelf: 'flex-start',
            marginTop: 8,
          }}
        >
          <Text style={{ color: C.blue, fontWeight: '700' }}>
            Sign out
          </Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  if (!profile) {
    return <AuthScreen />;
  }

  const roles = profile.roles || (
    profile.role ? [profile.role] : ['student']
  );

  const hasCoordinator =
    roles.includes('coordinator') &&
    profile.coordinatorApproved === true;

  const tabs = [
    { name: 'Companies', icon: '◫' },
    { name: 'Tracker', icon: '▤' },
    { name: 'Alerts', icon: '◌' },
    { name: 'Profile', icon: '○' },
    ...(hasCoordinator ? [{ name: 'T&P', icon: '▦' }] : []),
  ];

  const Screen =
    tab === 'Companies'
      ? CompaniesScreen
      : tab === 'Tracker'
        ? TrackerScreen
        : tab === 'Alerts'
          ? NotificationsScreen
          : tab === 'Profile'
            ? ProfileScreen
            : tab === 'T&P'
              ? CoordinatorScreen
              : ProfileScreen;

  const logout = async () => {
    try {
      await signOut(auth);
      setTab('Companies');
    } catch (error) {
      console.error('Sign out failed:', error);
    }
  };

  return (
    <SafeAreaView
      style={{
        flex: 1,
        backgroundColor: '#F7F8F7',
      }}
    >
      <ExpoStatusBar style="dark" />

      {/* Header */}
      <View
        style={{
          paddingHorizontal: 20,
          paddingVertical: 14,
          backgroundColor: '#FFFFFF',
          borderBottomWidth: 1,
          borderBottomColor: '#EEF1EE',
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 11,
          }}
        >
          <Image
            source={require('./logo.png')}
            style={{
              width: 40,
              height: 40,
              resizeMode: 'contain',
            }}
          />

          <View>
            <Text
              style={{
                fontSize: 21,
                fontWeight: '800',
                letterSpacing: -0.5,
                color: C.navy,
              }}
            >
              PlaceMate
            </Text>

            <Text
              style={{
                fontSize: 11,
                color: C.muted,
                marginTop: 2,
              }}
            >
              {profile.name} ·{' '}
              {hasCoordinator
                ? 'Student + Coordinator'
                : 'Student'}
            </Text>
          </View>
        </View>

        <TouchableOpacity
          onPress={logout}
          activeOpacity={0.7}
          style={{
            paddingVertical: 9,
            paddingHorizontal: 13,
            borderRadius: 18,
            backgroundColor: '#F1F4F1',
          }}
        >
          <Text style={{ color: C.blue, fontWeight: '700' }}>
            Sign out
          </Text>
        </TouchableOpacity>
      </View>

      {/* Show reminder only when completion is below 100%. */}
      {profileIncomplete &&
        !reminderDismissed &&
        completion && (
          <View
            style={{
              marginHorizontal: 14,
              marginTop: 12,
              marginBottom: 4,
              padding: 14,
              borderRadius: 12,
              backgroundColor: '#FFF7E8',
              borderWidth: 1,
              borderColor: '#F2D9A8',
            }}
          >
            <View
              style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <Text
                style={{
                  color: '#8A5A12',
                  fontSize: 14,
                  fontWeight: '800',
                }}
              >
                Complete your profile
              </Text>

              <TouchableOpacity
                onPress={() => setReminderDismissed(true)}
                hitSlop={10}
                activeOpacity={0.7}
                style={{ paddingHorizontal: 5, paddingVertical: 2 }}
              >
                <Text
                  style={{
                    fontSize: 22,
                    lineHeight: 25,
                    color: '#8A5A12',
                    fontWeight: '600',
                  }}
                >
                  ×
                </Text>
              </TouchableOpacity>
            </View>

            <Text
              style={{
                color: '#765A32',
                fontSize: 12,
                lineHeight: 18,
                marginTop: 6,
              }}
            >
              Your profile is {completion.percentage}% complete.
              Add the remaining details to complete your profile.
            </Text>

            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => setTab('Profile')}
              style={{
                alignSelf: 'flex-start',
                marginTop: 9,
              }}
            >
              <Text
                style={{
                  color: C.blue,
                  fontSize: 12,
                  fontWeight: '800',
                }}
              >
                Go to Profile →
              </Text>
            </TouchableOpacity>
          </View>
        )}

      {/* Current tab screen */}
      <View style={{ flex: 1 }}>
        <Screen key={firebaseUser.uid} />
      </View>

      {/* Bottom navigation */}
      <View
        style={{
          flexDirection: 'row',
          backgroundColor: '#FFFFFF',
          borderTopWidth: 1,
          borderTopColor: '#EEF1EE',
          paddingTop: 8,
          paddingBottom: Platform.OS === 'ios' ? 7 : 10,
          paddingHorizontal: 5,
        }}
      >
        {tabs.map(t => (
          <TouchableOpacity
            key={t.name}
            onPress={() => {
              if (t.name === 'Alerts') {
                openAlerts();
              } else {
                setTab(t.name);
              }
            }}
            style={{
              flex: 1,
              alignItems: 'center',
              paddingVertical: 7,
              marginHorizontal: 2,
              borderRadius: 15,
              backgroundColor:
                tab === t.name ? '#EAF2E9' : 'transparent',
            }}
          >
            <View style={{ position: 'relative' }}>
              <Text
                style={{
                  fontSize: 19,
                  color:
                    tab === t.name ? C.blue : '#89938C',
                }}
              >
                {t.icon}
              </Text>

              {t.name === 'Alerts' && unreadCount > 0 && (
                <View
                  style={{
                    position: 'absolute',
                    top: -8,
                    right: -13,
                    minWidth: 19,
                    height: 19,
                    borderRadius: 10,
                    backgroundColor: '#E53935',
                    alignItems: 'center',
                    justifyContent: 'center',
                    paddingHorizontal: 4,
                    borderWidth: 1.5,
                    borderColor: '#FFFFFF',
                  }}
                >
                  <Text
                    style={{
                      color: '#FFFFFF',
                      fontSize: 10,
                      fontWeight: '900',
                    }}
                  >
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </Text>
                </View>
              )}
            </View>

            <Text
              style={{
                fontSize: 10,
                fontWeight:
                  tab === t.name ? '800' : '600',
                color:
                  tab === t.name ? C.blue : C.muted,
                marginTop: 3,
              }}
            >
              {t.name}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </SafeAreaView>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <SafeAreaView
        edges={['top', 'bottom']}
        style={{
          flex: 1,
          backgroundColor: '#F7F8F7',
        }}
      >
        <AuthProvider>
          <Main />
        </AuthProvider>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}
