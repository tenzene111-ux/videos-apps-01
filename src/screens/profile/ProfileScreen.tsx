import React, { useEffect, useState, useCallback } from 'react';
import { StyleSheet, View, Text, Image, Pressable, FlatList, useWindowDimensions, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../../navigation/types';
import { useAuth } from '../../context/AuthContext';
import { fetchProfile, isFollowing as checkIsFollowing, toggleFollow } from '../../services/social';
import { fetchUserVideos, fetchLikedVideos } from '../../services/videos';
import { findOrCreateDirectConversation } from '../../services/messages';
import type { Profile, Video } from '../../types/database';
import { colors } from '../../constants/theme';

type Nav = NativeStackNavigationProp<RootStackParamList>;

function formatCount(n: number) {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return String(n);
}

export default function ProfileScreen({ navigation, userId }: { navigation: Nav; userId?: string }) {
  const { profile: myProfile, signOut } = useAuth();
  const targetId = userId ?? myProfile?.id;
  const isOwnProfile = targetId === myProfile?.id;
  const { width } = useWindowDimensions();
  const tileSize = (width - 4) / 3;

  const [profile, setProfile] = useState<Profile | null>(null);
  const [videos, setVideos] = useState<Video[]>([]);
  const [likedVideos, setLikedVideos] = useState<Video[]>([]);
  const [tab, setTab] = useState<'videos' | 'liked'>('videos');
  const [following, setFollowing] = useState(false);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!targetId) return;
    setLoading(true);
    try {
      const [p, v] = await Promise.all([fetchProfile(targetId), fetchUserVideos(targetId)]);
      setProfile(p);
      setVideos(v);
      if (!isOwnProfile && myProfile) {
        setFollowing(await checkIsFollowing(myProfile.id, targetId));
      }
      if (isOwnProfile) {
        setLikedVideos(await fetchLikedVideos(targetId));
      }
    } finally {
      setLoading(false);
    }
  }, [targetId, isOwnProfile, myProfile?.id]);

  useEffect(() => {
    load();
  }, [load]);

  const handleToggleFollow = async () => {
    if (!myProfile || !targetId) return;
    const next = !following;
    setFollowing(next);
    setProfile((p) => (p ? { ...p, follower_count: p.follower_count + (next ? 1 : -1) } : p));
    await toggleFollow(myProfile.id, targetId, !next);
  };

  const handleMessage = async () => {
    if (!myProfile || !targetId) return;
    const conversationId = await findOrCreateDirectConversation(myProfile.id, targetId);
    navigation.navigate('Chat', { conversationId, title: profile?.username ?? 'Chat' });
  };

  if (loading || !profile) {
    return (
      <SafeAreaView style={styles.container}>
        <ActivityIndicator color="#fff" style={{ marginTop: 60 }} />
      </SafeAreaView>
    );
  }

  const displayedVideos = tab === 'videos' ? videos : likedVideos;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <FlatList
        data={displayedVideos}
        keyExtractor={(item) => item.id}
        numColumns={3}
        ListHeaderComponent={
          <View style={styles.header}>
            <View style={styles.headerTop}>
              <Text style={styles.username}>@{profile.username}</Text>
              {isOwnProfile && (
                <Pressable onPress={signOut} hitSlop={10}>
                  <Ionicons name="log-out-outline" size={24} color={colors.text} />
                </Pressable>
              )}
            </View>
            <Image source={{ uri: profile.avatar_url ?? undefined }} style={styles.avatar} />
            <Text style={styles.displayName}>{profile.display_name ?? profile.username}</Text>

            <View style={styles.statsRow}>
              <Pressable style={styles.stat} onPress={() => navigation.navigate('FollowList', { userId: profile.id, mode: 'following' })}>
                <Text style={styles.statNumber}>{formatCount(profile.following_count)}</Text>
                <Text style={styles.statLabel}>Following</Text>
              </Pressable>
              <Pressable style={styles.stat} onPress={() => navigation.navigate('FollowList', { userId: profile.id, mode: 'followers' })}>
                <Text style={styles.statNumber}>{formatCount(profile.follower_count)}</Text>
                <Text style={styles.statLabel}>Followers</Text>
              </Pressable>
              <View style={styles.stat}>
                <Text style={styles.statNumber}>{formatCount(profile.like_count)}</Text>
                <Text style={styles.statLabel}>Likes</Text>
              </View>
            </View>

            {profile.bio ? <Text style={styles.bio}>{profile.bio}</Text> : null}

            {isOwnProfile ? (
              <Pressable style={styles.editButton} onPress={() => navigation.navigate('EditProfile')}>
                <Text style={styles.editButtonText}>Edit profile</Text>
              </Pressable>
            ) : (
              <View style={styles.actionRow}>
                <Pressable style={[styles.followButton, following && styles.followingButton]} onPress={handleToggleFollow}>
                  <Text style={styles.followButtonText}>{following ? 'Following' : 'Follow'}</Text>
                </Pressable>
                <Pressable style={styles.messageButton} onPress={handleMessage}>
                  <Text style={styles.followButtonText}>Message</Text>
                </Pressable>
              </View>
            )}

            <View style={styles.tabRow}>
              <Pressable style={styles.tabButton} onPress={() => setTab('videos')}>
                <Ionicons name="grid" size={20} color={tab === 'videos' ? colors.text : colors.textDim} />
              </Pressable>
              {isOwnProfile && (
                <Pressable style={styles.tabButton} onPress={() => setTab('liked')}>
                  <Ionicons name="heart" size={20} color={tab === 'liked' ? colors.text : colors.textDim} />
                </Pressable>
              )}
            </View>
          </View>
        }
        renderItem={({ item }) => (
          <View style={[styles.tile, { width: tileSize, height: tileSize * 1.5 }]}>
            <Image source={{ uri: item.thumbnail_url ?? undefined }} style={StyleSheet.absoluteFill} />
            <View style={styles.tileOverlay}>
              <Ionicons name="play" size={12} color="#fff" />
              <Text style={styles.tileViews}>{formatCount(item.view_count)}</Text>
            </View>
          </View>
        )}
        ListEmptyComponent={<Text style={styles.empty}>No videos yet.</Text>}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: { alignItems: 'center', paddingHorizontal: 16, paddingBottom: 16 },
  headerTop: { flexDirection: 'row', width: '100%', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  username: { color: colors.text, fontSize: 16, fontWeight: '700' },
  avatar: { width: 88, height: 88, borderRadius: 44, backgroundColor: colors.surfaceAlt, marginTop: 8 },
  displayName: { color: colors.text, fontSize: 14, marginTop: 8 },
  statsRow: { flexDirection: 'row', gap: 32, marginTop: 16 },
  stat: { alignItems: 'center' },
  statNumber: { color: colors.text, fontWeight: '700', fontSize: 16 },
  statLabel: { color: colors.textDim, fontSize: 12, marginTop: 2 },
  bio: { color: colors.text, fontSize: 13, marginTop: 12, textAlign: 'center' },
  editButton: {
    marginTop: 16,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 6,
    paddingHorizontal: 24,
    paddingVertical: 8,
  },
  editButtonText: { color: colors.text, fontWeight: '600' },
  actionRow: { flexDirection: 'row', gap: 8, marginTop: 16 },
  followButton: { backgroundColor: colors.accent, borderRadius: 6, paddingHorizontal: 24, paddingVertical: 8 },
  followingButton: { backgroundColor: colors.surfaceAlt },
  messageButton: { backgroundColor: colors.surfaceAlt, borderRadius: 6, paddingHorizontal: 24, paddingVertical: 8 },
  followButtonText: { color: colors.text, fontWeight: '600' },
  tabRow: {
    flexDirection: 'row',
    marginTop: 20,
    width: '100%',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  tabButton: { flex: 1, alignItems: 'center', paddingVertical: 12 },
  tile: { backgroundColor: colors.surfaceAlt, margin: 1 },
  tileOverlay: { position: 'absolute', bottom: 4, left: 4, flexDirection: 'row', alignItems: 'center', gap: 3 },
  tileViews: { color: '#fff', fontSize: 11, fontWeight: '600' },
  empty: { color: colors.textDim, textAlign: 'center', marginTop: 24 },
});
