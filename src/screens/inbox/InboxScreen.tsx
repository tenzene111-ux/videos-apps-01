import React, { useEffect, useState } from 'react';
import { StyleSheet, View, Text, FlatList, Pressable, Image } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../../navigation/types';
import { useAuth } from '../../context/AuthContext';
import { fetchNotifications, markAllNotificationsRead, subscribeToNotifications } from '../../services/notifications';
import { fetchConversations } from '../../services/messages';
import type { AppNotification, Conversation } from '../../types/database';
import { colors } from '../../constants/theme';

type Nav = NativeStackNavigationProp<RootStackParamList>;

function notificationText(n: AppNotification) {
  switch (n.type) {
    case 'like':
      return 'liked your video';
    case 'comment':
      return 'commented on your video';
    case 'follow':
      return 'started following you';
    case 'mention':
      return 'mentioned you';
    default:
      return 'sent a notification';
  }
}

export default function InboxScreen() {
  const navigation = useNavigation<Nav>();
  const { profile } = useAuth();
  const [tab, setTab] = useState<'activity' | 'messages'>('activity');
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [conversations, setConversations] = useState<Conversation[]>([]);

  useEffect(() => {
    if (!profile) return;
    fetchNotifications(profile.id).then(setNotifications);
    markAllNotificationsRead(profile.id);
    const unsubscribe = subscribeToNotifications(profile.id, (n) => setNotifications((prev) => [n, ...prev]));
    return unsubscribe;
  }, [profile?.id]);

  useEffect(() => {
    if (!profile || tab !== 'messages') return;
    fetchConversations(profile.id).then(setConversations);
  }, [profile?.id, tab]);

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.tabHeader}>
        <Pressable onPress={() => setTab('activity')}>
          <Text style={[styles.tabLabel, tab === 'activity' && styles.tabLabelActive]}>Activity</Text>
        </Pressable>
        <Pressable onPress={() => setTab('messages')}>
          <Text style={[styles.tabLabel, tab === 'messages' && styles.tabLabelActive]}>Messages</Text>
        </Pressable>
      </View>

      {tab === 'activity' ? (
        <FlatList
          data={notifications}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ padding: 12 }}
          ListEmptyComponent={<Text style={styles.empty}>No activity yet.</Text>}
          renderItem={({ item }) => (
            <Pressable
              style={styles.row}
              onPress={() => item.actor && navigation.navigate('OtherProfile', { userId: item.actor.id })}
            >
              <Image source={{ uri: item.actor?.avatar_url ?? undefined }} style={styles.avatar} />
              <Text style={styles.rowText}>
                <Text style={styles.rowUser}>@{item.actor?.username ?? 'someone'}</Text> {notificationText(item)}
              </Text>
              {item.video?.thumbnail_url && (
                <Image source={{ uri: item.video.thumbnail_url }} style={styles.thumb} />
              )}
            </Pressable>
          )}
        />
      ) : (
        <FlatList
          data={conversations}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ padding: 12 }}
          ListEmptyComponent={<Text style={styles.empty}>No messages yet.</Text>}
          renderItem={({ item }) => (
            <Pressable
              style={styles.row}
              onPress={() =>
                navigation.navigate('Chat', {
                  conversationId: item.id,
                  title: item.other_member?.username ?? 'Chat',
                })
              }
            >
              <Image source={{ uri: item.other_member?.avatar_url ?? undefined }} style={styles.avatar} />
              <View style={{ flex: 1 }}>
                <Text style={styles.rowUser}>@{item.other_member?.username ?? 'user'}</Text>
                <Text style={styles.rowSubtext} numberOfLines={1}>
                  {item.last_message?.body ?? 'Say hi!'}
                </Text>
              </View>
              {Boolean(item.unread_count) && (
                <View style={styles.unreadBadge}>
                  <Text style={styles.unreadBadgeText}>{item.unread_count}</Text>
                </View>
              )}
            </Pressable>
          )}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  tabHeader: { flexDirection: 'row', justifyContent: 'center', gap: 24, paddingVertical: 12 },
  tabLabel: { color: colors.textDim, fontSize: 16, fontWeight: '700' },
  tabLabelActive: { color: colors.text },
  empty: { color: colors.textDim, textAlign: 'center', marginTop: 40 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 },
  avatar: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.surfaceAlt },
  rowText: { color: colors.text, flex: 1, fontSize: 14 },
  rowUser: { fontWeight: '700' },
  rowSubtext: { color: colors.textDim, fontSize: 13, marginTop: 2 },
  thumb: { width: 40, height: 52, borderRadius: 4, backgroundColor: colors.surfaceAlt },
  unreadBadge: {
    backgroundColor: colors.accent,
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 5,
  },
  unreadBadgeText: { color: '#fff', fontSize: 11, fontWeight: '700' },
});
