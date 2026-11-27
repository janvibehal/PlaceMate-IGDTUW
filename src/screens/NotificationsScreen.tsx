
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Text,
  TouchableOpacity,
} from 'react-native';

import { useAuth } from '../context/AuthContext';
import {
  watchMyNotifications,
  markNotificationRead,
} from '../lib/data';

import {
  Card,
  Heading,
  Page,
  C,
} from '../components/UI';

const formatDate = (value: any) => {
  const date = value?.toDate?.();

  return date
    ? date.toLocaleString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
      })
    : '';
};

export default function NotificationsScreen() {
  const { profile } = useAuth();

  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!profile?.uid) {
      setItems([]);
      setLoading(false);
      return;
    }

    return watchMyNotifications(
      profile.uid,
      notifications => {
        setItems(notifications);
        setLoading(false);
        setError('');
      },
      listenerError => {
        setLoading(false);
        setError(listenerError.message || 'Could not load alerts.');
      }
    );
  }, [profile?.uid]);

  const handleRead = async (id: string) => {
    try {
      await markNotificationRead(id);
    } catch (readError: any) {
      Alert.alert(
        'Could not update alert',
        readError?.message || 'Please try again.'
      );
    }
  };

  return (
    <Page>
      <Heading sub="Company announcements and important placement updates.">
        Alerts
      </Heading>

      {loading ? (
        <Card>
          <ActivityIndicator color={C.blue} />
          <Text style={{ color: C.muted, textAlign: 'center', marginTop: 8 }}>
            Loading alerts…
          </Text>
        </Card>
      ) : error ? (
        <Card>
          <Text style={{ color: C.red, fontWeight: '800' }}>
            Could not load alerts
          </Text>
          <Text style={{ color: C.muted, marginTop: 5 }}>{error}</Text>
        </Card>
      ) : items.length === 0 ? (
        <Card>
          <Text style={{ color: C.muted, lineHeight: 21 }}>
            No alerts yet. When a company drive is published, its announcement
            will appear here.
          </Text>
        </Card>
      ) : (
        items.map(notification => (
          <TouchableOpacity
            key={notification.id}
            activeOpacity={0.8}
            onPress={() => {
              if (!notification.read) {
                handleRead(notification.id);
              }
            }}
          >
            <Card
              style={
                !notification.read
                  ? {
                      backgroundColor: '#F0F7F0',
                      borderColor: '#D6E8D6',
                    }
                  : undefined
              }
            >
              <Text
                style={{
                  fontWeight: '900',
                  color: C.navy,
                  fontSize: 15,
                }}
              >
                {notification.title || 'Placement update'}
              </Text>

              <Text
                style={{
                  color: C.muted,
                  marginTop: 6,
                  lineHeight: 20,
                }}
              >
                {notification.body || 'There is a new placement announcement.'}
              </Text>

              {!!notification.createdAt && (
                <Text
                  style={{
                    color: C.muted,
                    fontSize: 11,
                    marginTop: 8,
                  }}
                >
                  {formatDate(notification.createdAt)}
                </Text>
              )}

              {!notification.read && (
                <Text
                  style={{
                    color: C.green,
                    fontWeight: '800',
                    fontSize: 11,
                    marginTop: 9,
                  }}
                >
                  NEW · Tap to mark as read
                </Text>
              )}
            </Card>
          </TouchableOpacity>
        ))
      )}
    </Page>
  );
}
