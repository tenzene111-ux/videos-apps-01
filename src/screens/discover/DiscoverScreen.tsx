import React, { useEffect, useState } from 'react';
import { StyleSheet, View, Text, TextInput, FlatList, Pressable, Image, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../../navigation/types';
import { fetchTrendingHashtags, searchVideos, searchProfiles } from '../../services/videos';
import type { Video, Profile } from '../../types/database';
import { colors } from '../../constants/theme';

type Nav = NativeStackNavigationProp<RootStackParamList>;

export default function DiscoverScreen() {
  const navigation = useNavigation<Nav>();
  const { width } = useWindowDimensions();
  const tileSize = (width - 6) / 3;
  const [term, setTerm] = useState('');
  const [hashtags, setHashtags] = useState<{ id: string; tag: string; usage_count: number }[]>([]);
  const [videoResults, setVideoResults] = useState<Video[]>([]);
  const [profileResults, setProfileResults] = useState<Profile[]>([]);

  useEffect(() => {
    fetchTrendingHashtags().then(setHashtags);
  }, []);

  useEffect(() => {
    const handle = setTimeout(async () => {
      if (!term.trim()) {
        setVideoResults([]);
        setProfileResults([]);
        return;
      }
      const [videos, profiles] = await Promise.all([searchVideos(term.trim()), searchProfiles(term.trim())]);
      setVideoResults(videos);
      setProfileResults(profiles as Profile[]);
    }, 350);
    return () => clearTimeout(handle);
  }, [term]);

  const searching = term.trim().length > 0;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.searchRow}>
        <Ionicons name="search" size={18} color={colors.textDim} style={{ marginLeft: 12 }} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search accounts and videos"
          placeholderTextColor={colors.textDim}
          value={term}
          onChangeText={setTerm}
        />
      </View>

      {!searching ? (
        <FlatList
          data={hashtags}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ padding: 12 }}
          ListHeaderComponent={<Text style={styles.sectionTitle}>Trending hashtags</Text>}
          renderItem={({ item }) => (
            <Pressable style={styles.hashtagRow} onPress={() => setTerm(item.tag)}>
              <View style={styles.hashtagIcon}>
                <Text style={styles.hashtagIconText}>#</Text>
              </View>
              <View>
                <Text style={styles.hashtagName}>#{item.tag}</Text>
                <Text style={styles.hashtagCount}>{item.usage_count} posts</Text>
              </View>
            </Pressable>
          )}
        />
      ) : (
        <FlatList
          data={profileResults}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ padding: 12 }}
          ListHeaderComponent={
            <>
              {profileResults.length > 0 && <Text style={styles.sectionTitle}>Accounts</Text>}
            </>
          }
          renderItem={({ item }) => (
            <Pressable style={styles.profileRow} onPress={() => navigation.navigate('OtherProfile', { userId: item.id })}>
              <Image source={{ uri: item.avatar_url ?? undefined }} style={styles.profileAvatar} />
              <View>
                <Text style={styles.hashtagName}>@{item.username}</Text>
                <Text style={styles.hashtagCount}>{item.follower_count} followers</Text>
              </View>
            </Pressable>
          )}
          ListFooterComponent={
            <>
              {videoResults.length > 0 && <Text style={styles.sectionTitle}>Videos</Text>}
              <View style={styles.grid}>
                {videoResults.map((video) => (
                  <Pressable
                    key={video.id}
                    style={[styles.tile, { width: tileSize, height: tileSize * 1.5 }]}
                    onPress={() => navigation.navigate('OtherProfile', { userId: video.owner_id })}
                  >
                    <Image source={{ uri: video.thumbnail_url ?? undefined }} style={StyleSheet.absoluteFill} />
                    <View style={styles.tileOverlay}>
                      <Ionicons name="play" size={12} color="#fff" />
                      <Text style={styles.tileViews}>{video.view_count}</Text>
                    </View>
                  </Pressable>
                ))}
              </View>
            </>
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: 10,
    marginHorizontal: 12,
    marginTop: 8,
  },
  searchInput: { flex: 1, color: colors.text, paddingHorizontal: 8, paddingVertical: 10 },
  sectionTitle: { color: colors.text, fontWeight: '700', fontSize: 16, marginVertical: 12 },
  hashtagRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 },
  hashtagIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hashtagIconText: { color: colors.text, fontWeight: '700', fontSize: 16 },
  hashtagName: { color: colors.text, fontWeight: '600', fontSize: 14 },
  hashtagCount: { color: colors.textDim, fontSize: 12, marginTop: 2 },
  profileRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8 },
  profileAvatar: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.surfaceAlt },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 1 },
  tile: { backgroundColor: colors.surfaceAlt },
  tileOverlay: { position: 'absolute', bottom: 4, left: 4, flexDirection: 'row', alignItems: 'center', gap: 3 },
  tileViews: { color: '#fff', fontSize: 11, fontWeight: '600' },
});
