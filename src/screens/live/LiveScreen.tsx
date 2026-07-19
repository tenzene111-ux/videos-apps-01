import React, { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View, Text, FlatList, Pressable, Image, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import type { RootStackParamList } from '../../navigation/types';
import { fetchLiveStreams } from '../../services/live';
import type { LiveStream } from '../../types/database';
import { colors } from '../../constants/theme';

type Nav = NativeStackNavigationProp<RootStackParamList>;

export default function LiveScreen() {
  const navigation = useNavigation<Nav>();
  const [streams, setStreams] = useState<LiveStream[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(() => {
    fetchLiveStreams().then(setStreams);
  }, []);

  useFocusEffect(load);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchLiveStreams().then(setStreams);
    setRefreshing(false);
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Live now</Text>
        <Pressable style={styles.goLiveButton} onPress={() => navigation.navigate('GoLive')}>
          <Ionicons name="radio" size={16} color="#fff" />
          <Text style={styles.goLiveText}>Go LIVE</Text>
        </Pressable>
      </View>

      <FlatList
        data={streams}
        keyExtractor={(item) => item.id}
        numColumns={2}
        contentContainerStyle={{ padding: 8 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#fff" />}
        ListEmptyComponent={<Text style={styles.empty}>Nobody is live right now.</Text>}
        renderItem={({ item }) => (
          <Pressable style={styles.card} onPress={() => navigation.navigate('WatchLive', { streamId: item.id })}>
            <Image source={{ uri: item.host?.avatar_url ?? undefined }} style={StyleSheet.absoluteFill} blurRadius={20} />
            <View style={styles.liveBadge}>
              <Text style={styles.liveBadgeText}>LIVE</Text>
            </View>
            <View style={styles.viewerBadge}>
              <Ionicons name="eye" size={12} color="#fff" />
              <Text style={styles.viewerBadgeText}>{item.viewer_count}</Text>
            </View>
            <View style={styles.cardFooter}>
              <Image source={{ uri: item.host?.avatar_url ?? undefined }} style={styles.cardAvatar} />
              <Text style={styles.cardUsername} numberOfLines={1}>
                @{item.host?.username}
              </Text>
            </View>
          </Pressable>
        )}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16 },
  headerTitle: { color: colors.text, fontSize: 20, fontWeight: '800' },
  goLiveButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.accent,
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  goLiveText: { color: '#fff', fontWeight: '700', fontSize: 13 },
  empty: { color: colors.textDim, textAlign: 'center', marginTop: 60 },
  card: {
    flex: 1,
    aspectRatio: 0.75,
    margin: 4,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: colors.surfaceAlt,
  },
  liveBadge: {
    position: 'absolute',
    top: 8,
    left: 8,
    backgroundColor: colors.accent,
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  liveBadgeText: { color: '#fff', fontSize: 10, fontWeight: '800' },
  viewerBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: 'rgba(0,0,0,0.5)',
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  viewerBadgeText: { color: '#fff', fontSize: 10, fontWeight: '700' },
  cardFooter: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    padding: 8,
    backgroundColor: 'rgba(0,0,0,0.4)',
  },
  cardAvatar: { width: 20, height: 20, borderRadius: 10, backgroundColor: colors.surface },
  cardUsername: { color: '#fff', fontSize: 12, fontWeight: '600', flexShrink: 1 },
});
