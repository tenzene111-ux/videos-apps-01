import React, { useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet, View, Text, Pressable, FlatList, Dimensions, ActivityIndicator, RefreshControl } from 'react-native';
import type { ViewToken } from 'react-native';
import { useIsFocused, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../../navigation/types';
import { useAuth } from '../../context/AuthContext';
import { fetchForYouFeed, fetchFollowingFeed } from '../../services/videos';
import type { Video } from '../../types/database';
import VideoFeedItem from '../../components/feed/VideoFeedItem';
import { colors } from '../../constants/theme';
import { Share } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

type Nav = NativeStackNavigationProp<RootStackParamList>;

export default function HomeFeedScreen() {
  const navigation = useNavigation<Nav>();
  const { session } = useAuth();
  const isFocused = useIsFocused();
  const [tab, setTab] = useState<'forYou' | 'following'>('forYou');
  const [videos, setVideos] = useState<Video[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data =
        tab === 'forYou'
          ? await fetchForYouFeed(session?.user?.id)
          : session?.user
          ? await fetchFollowingFeed(session.user.id)
          : [];
      setVideos(data);
      setActiveIndex(0);
    } finally {
      setLoading(false);
    }
  }, [tab, session?.user?.id]);

  useEffect(() => {
    load();
  }, [load]);

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const viewabilityConfig = useRef({ itemVisiblePercentThreshold: 70 }).current;
  const onViewableItemsChanged = useRef(({ viewableItems }: { viewableItems: ViewToken[] }) => {
    if (viewableItems.length > 0 && viewableItems[0].index != null) {
      setActiveIndex(viewableItems[0].index);
    }
  }).current;

  return (
    <View style={styles.container}>
      <View style={styles.tabHeader}>
        <Pressable onPress={() => setTab('following')}>
          <Text style={[styles.tabLabel, tab === 'following' && styles.tabLabelActive]}>Following</Text>
        </Pressable>
        <Pressable onPress={() => setTab('forYou')}>
          <Text style={[styles.tabLabel, tab === 'forYou' && styles.tabLabelActive]}>For You</Text>
        </Pressable>
      </View>

      <Pressable style={styles.liveButton} onPress={() => navigation.navigate('Live')} hitSlop={10}>
        <Ionicons name="radio" size={22} color="#fff" />
      </Pressable>

      {loading ? (
        <ActivityIndicator style={StyleSheet.absoluteFill} color="#fff" />
      ) : videos.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyText}>
            {tab === 'following' ? 'Follow people to see their videos here.' : 'No videos yet. Be the first to post!'}
          </Text>
        </View>
      ) : (
        <FlatList
          data={videos}
          keyExtractor={(item) => item.id}
          pagingEnabled
          showsVerticalScrollIndicator={false}
          snapToInterval={SCREEN_HEIGHT}
          decelerationRate="fast"
          viewabilityConfig={viewabilityConfig}
          onViewableItemsChanged={onViewableItemsChanged}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#fff" />}
          renderItem={({ item, index }) => (
            <VideoFeedItem
              video={item}
              isActive={isFocused && index === activeIndex}
              onPressComments={(video) => navigation.navigate('Comments', { video })}
              onPressProfile={(userId) => navigation.navigate('OtherProfile', { userId })}
              onPressShare={(video) => Share.share({ message: `Check out this video on TokFlow: ${video.video_url}` })}
            />
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  tabHeader: {
    position: 'absolute',
    top: 56,
    left: 0,
    right: 0,
    zIndex: 10,
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 24,
  },
  tabLabel: { color: 'rgba(255,255,255,0.6)', fontSize: 16, fontWeight: '700' },
  tabLabelActive: { color: '#fff' },
  liveButton: { position: 'absolute', top: 54, right: 16, zIndex: 10 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 32 },
  emptyText: { color: colors.textDim, fontSize: 15, textAlign: 'center' },
});
