
import React, {useEffect, useState} from 'react';
import {
  SafeAreaView,
  Text,
  TouchableOpacity,
  View,
  Image,
  Platform
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {signOut} from 'firebase/auth';
import {StatusBar as ExpoStatusBar} from 'expo-status-bar';

import {AuthProvider, useAuth} from './src/context/AuthContext';
import {auth} from './src/lib/firebase';
import {watchDrives} from './src/lib/data';
import {Drive} from './src/types';

import AuthScreen from './src/screens/AuthScreen';
import ProfileScreen from './src/screens/ProfileScreen';
import CompaniesScreen from './src/screens/CompaniesScreen';
import CoordinatorScreen from './src/screens/CoordinatorScreen';
import TrackerScreen from './src/screens/TrackerScreen';
import NotificationsScreen from './src/screens/NotificationsScreen';
import {Loading, C} from './src/components/UI';

function Main() {
  const {firebaseUser, profile, loading} = useAuth();

  const [tab, setTab] = useState('Companies');
  const [drives, setDrives] = useState<Drive[]>([]);
  const [seenIds, setSeenIds] = useState<string[]>([]);
  const [seenLoaded, setSeenLoaded] = useState(false);

  const storageKey = firebaseUser
    ? `placemate_seen_drives_${firebaseUser.uid}`
    : null;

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
        if (active) setSeenLoaded(true);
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

  // Calculate unread drive announcements.
  const unreadCount = seenLoaded
    ? drives.filter(d => !seenIds.includes(d.id)).length
    : 0;

  // Opening Alerts marks every currently visible announcement as read.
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

  // If a new drive arrives while Alerts is already open,
  // consider it read immediately.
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

  if (loading) return <Loading />;
  if (!firebaseUser || !profile) return <AuthScreen />;

  const roles = profile.roles || (
    profile.role ? [profile.role] : ['student']
  );

  const hasCoordinator =
    roles.includes('coordinator') &&
    profile.coordinatorApproved === true;

  const tabs = [
    {name: 'Companies', icon: '◫'},
    {name: 'Tracker', icon: '▤'},
    {name: 'Alerts', icon: '◌'},
    {name: 'Profile', icon: '○'},
    ...(hasCoordinator ? [{name: 'T&P', icon: '▦'}] : [])
  ];

  const Screen =
    tab === 'Companies' ? CompaniesScreen :
    tab === 'Tracker' ? TrackerScreen :
    tab === 'Alerts' ? NotificationsScreen :
    tab === 'Profile' ? ProfileScreen :
    tab === 'T&P' ? CoordinatorScreen :
    ProfileScreen;

  const logout = async () => {
    try {
      await signOut(auth);
      setTab('Companies');
    } catch (error) {
      console.error('Sign out failed:', error);
    }
  };

  return (
    <SafeAreaView style={{flex: 1, backgroundColor: '#F7F8F7'}}>
      <ExpoStatusBar style="dark" />

      <View style={{
        paddingHorizontal: 20,
        paddingVertical: 14,
        backgroundColor: '#FFFFFF',
        borderBottomWidth: 1,
        borderBottomColor: '#EEF1EE',
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center'
      }}>
        <View style={{flexDirection: 'row', alignItems: 'center', gap: 11}}>
          <Image
            source={require('./logo.png')}
            style={{width: 40, height: 40, resizeMode: 'contain'}}
          />

          <View>
            <Text style={{
              fontSize: 21,
              fontWeight: '800',
              letterSpacing: -0.5,
              color: C.navy
            }}>
              PlaceMate
            </Text>

            <Text style={{
              fontSize: 11,
              color: C.muted,
              marginTop: 2
            }}>
              {profile.name} · {hasCoordinator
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
            backgroundColor: '#F1F4F1'
          }}
        >
          <Text style={{color: C.blue, fontWeight: '700'}}>
            Sign out
          </Text>
        </TouchableOpacity>
      </View>

      <View style={{flex: 1}}>
        <Screen key={firebaseUser.uid} />
      </View>

      <View style={{
        flexDirection: 'row',
        backgroundColor: '#FFFFFF',
        borderTopWidth: 1,
        borderTopColor: '#EEF1EE',
        paddingTop: 8,
        paddingBottom: Platform.OS === 'ios' ? 7 : 10,
        paddingHorizontal: 5
      }}>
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
                tab === t.name ? '#EAF2E9' : 'transparent'
            }}
          >
            <View style={{position: 'relative'}}>
              <Text style={{
                fontSize: 19,
                color: tab === t.name ? C.blue : '#89938C'
              }}>
                {t.icon}
              </Text>

              {t.name === 'Alerts' && unreadCount > 0 && (
                <View style={{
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
                  borderColor: '#FFFFFF'
                }}>
                  <Text style={{
                    color: '#FFFFFF',
                    fontSize: 10,
                    fontWeight: '900'
                  }}>
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </Text>
                </View>
              )}
            </View>

            <Text style={{
              fontSize: 10,
              fontWeight: tab === t.name ? '800' : '600',
              color: tab === t.name ? C.blue : C.muted,
              marginTop: 3
            }}>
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
    <AuthProvider>
      <Main />
    </AuthProvider>
  );
}
