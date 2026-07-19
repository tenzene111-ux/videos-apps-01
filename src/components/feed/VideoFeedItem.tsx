import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View, Pressable, Dimensions } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { useVideoPlayer, VideoView } from 'expo-video';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { toggleLike, registerView } from '../../services/videos';
import { toggleFollow, isFollowing as checkIsFollowing } from '../../services/social';
import type { Video } from '../../types/database';
import { colors, filterPresets } from '../../constants/theme';
import ActionSidebar from './ActionSidebar';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

interface Props {
  video: Video;
  isActive: boolean;
  onPressComments: (video: Video) => void;
  onPressProfile: (userId: string) => void;
  onPressShare: (video: Video) => void;
}

export default function VideoFeedItem({ video, isActive, onPressComments, onPressProfile, onPressShare }: Props) {
  const { session, profile } = useAuth();
  const [liked, setLiked] = useState(Boolean(video.viewer_has_liked));
  const [likeCount, setLikeCount] = useState(video.like_count);
  const [saved, setSaved] = useState(false);
  const [isFollowing, setIsFollowing] = useState(false);
  const [paused, setPaused] = useState(false);
  const heartScale = useSharedValue(0);

  const player = useVideoPlayer(video.video_url, (p) => {
    p.loop = true;
    p.muted = false;
  });

  useEffect(() => {
    if (session?.user && session.user.id !== video.owner_id) {
      checkIsFollowing(session.user.id, video.owner_id).then(setIsFollowing);
    }
  }, [session?.user?.id, video.owner_id]);

  useEffect(() => {
    if (isActive && !paused) {
      player.play();
      registerView(video.id).catch(() => {});
    } else {
      player.pause();
    }
  }, [isActive, paused, player, video.id]);

  const bigHeartStyle = useAnimatedStyle(() => ({
    transform: [{ scale: heartScale.value }],
    opacity: heartScale.value > 0 ? 1 : 0,
  }));

  const doLike = async () => {
    const nextLiked = !liked;
    setLiked(nextLiked);
    setLikeCount((c) => c + (nextLiked ? 1 : -1));
    if (session?.user) {
      try {
        await toggleLike(session.user.id, video.id, liked);
      } catch {
        setLiked(!nextLiked);
        setLikeCount((c) => c + (nextLiked ? -1 : 1));
      }
    }
  };

  const handleDoubleTap = () => {
    if (!liked) doLike();
    heartScale.value = withSpring(1, { damping: 8 }, () => {
      heartScale.value = withTiming(0, { duration: 250 });
    });
  };

  const lastTap = useRef(0);
  const handleTap = () => {
    const now = Date.now();
    if (now - lastTap.current < 280) {
      handleDoubleTap();
    } else {
      setTimeout(() => {
        if (Date.now() - lastTap.current >= 280) {
          setPaused((p) => !p);
        }
      }, 280);
    }
    lastTap.current = now;
  };

  const handleFollow = async () => {
    const next = !isFollowing;
    setIsFollowing(next);
    if (session?.user && video.owner_id !== session.user.id) {
      try {
        await toggleFollow(session.user.id, video.owner_id, !next);
      } catch {
        setIsFollowing(!next);
      }
    }
  };

  const activeFilter = filterPresets.find((f) => f.key === video.filter);

  return (
    <View style={styles.container}>
      <Pressable style={StyleSheet.absoluteFill} onPress={handleTap}>
        <VideoView player={player} style={StyleSheet.absoluteFill} contentFit="cover" nativeControls={false} />
        {activeFilter?.overlay && (
          <View
            pointerEvents="none"
            style={[StyleSheet.absoluteFill, { backgroundColor: activeFilter.overlay, opacity: activeFilter.opacity }]}
          />
        )}
        {paused && (
          <View style={styles.pauseIconWrap} pointerEvents="none">
            <Ionicons name="play" size={64} color="rgba(255,255,255,0.85)" />
          </View>
        )}
        <Animated.View style={[styles.bigHeart, bigHeartStyle]} pointerEvents="none">
          <Ionicons name="heart" size={110} color={colors.accent} />
        </Animated.View>
      </Pressable>

      <View style={styles.bottomRow}>
        <View style={styles.info}>
          <Pressable onPress={() => onPressProfile(video.owner_id)}>
            <Text style={styles.username}>@{video.owner?.username ?? 'user'}</Text>
          </Pressable>
          {video.caption ? <Text style={styles.caption}>{video.caption}</Text> : null}
          <View style={styles.soundRow}>
            <Ionicons name="musical-notes" size={14} color="#fff" />
            <Text style={styles.soundText} numberOfLines={1}>
              {video.sound?.title ? `${video.sound.title} - ${video.sound.artist ?? 'original'}` : 'original sound'}
            </Text>
          </View>
        </View>

        <ActionSidebar
          avatarUrl={video.owner?.avatar_url}
          isFollowing={isFollowing || video.owner_id === profile?.id}
          onPressAvatar={() => onPressProfile(video.owner_id)}
          onToggleFollow={handleFollow}
          liked={liked}
          likeCount={likeCount}
          onToggleLike={doLike}
          commentCount={video.comment_count}
          onPressComments={() => onPressComments(video)}
          shareCount={video.share_count}
          onPressShare={() => onPressShare(video)}
          saved={saved}
          onToggleSave={() => setSaved((s) => !s)}
          soundTitle={video.sound?.title}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { height: SCREEN_HEIGHT, width: '100%', backgroundColor: '#000' },
  pauseIconWrap: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
  bigHeart: { position: 'absolute', top: '40%', left: '50%', marginLeft: -55, marginTop: -55 },
  bottomRow: {
    position: 'absolute',
    bottom: 90,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    paddingHorizontal: 12,
  },
  info: { flex: 1, paddingRight: 12, gap: 6 },
  username: { color: '#fff', fontWeight: '700', fontSize: 16 },
  caption: { color: '#fff', fontSize: 14 },
  soundRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  soundText: { color: '#fff', fontSize: 13, flexShrink: 1 },
});
