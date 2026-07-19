import React from 'react';
import { StyleSheet, Text, View, Pressable, Image } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../constants/theme';

function formatCount(n: number) {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return String(n);
}

interface Props {
  avatarUrl?: string | null;
  isFollowing: boolean;
  onPressAvatar: () => void;
  onToggleFollow: () => void;
  liked: boolean;
  likeCount: number;
  onToggleLike: () => void;
  commentCount: number;
  onPressComments: () => void;
  shareCount: number;
  onPressShare: () => void;
  saved: boolean;
  onToggleSave: () => void;
  soundTitle?: string;
}

export default function ActionSidebar({
  avatarUrl,
  isFollowing,
  onPressAvatar,
  onToggleFollow,
  liked,
  likeCount,
  onToggleLike,
  commentCount,
  onPressComments,
  shareCount,
  onPressShare,
  saved,
  onToggleSave,
  soundTitle,
}: Props) {
  return (
    <View style={styles.container}>
      <Pressable onPress={onPressAvatar} style={styles.avatarWrap}>
        <Image source={{ uri: avatarUrl ?? undefined }} style={styles.avatar} />
        {!isFollowing && (
          <Pressable style={styles.followBadge} onPress={onToggleFollow} hitSlop={8}>
            <Ionicons name="add" size={14} color="#fff" />
          </Pressable>
        )}
      </Pressable>

      <Pressable style={styles.action} onPress={onToggleLike} hitSlop={8}>
        <Ionicons name={liked ? 'heart' : 'heart-outline'} size={34} color={liked ? colors.accent : '#fff'} />
        <Text style={styles.actionLabel}>{formatCount(likeCount)}</Text>
      </Pressable>

      <Pressable style={styles.action} onPress={onPressComments} hitSlop={8}>
        <Ionicons name="chatbubble-ellipses" size={32} color="#fff" />
        <Text style={styles.actionLabel}>{formatCount(commentCount)}</Text>
      </Pressable>

      <Pressable style={styles.action} onPress={onToggleSave} hitSlop={8}>
        <Ionicons name={saved ? 'bookmark' : 'bookmark-outline'} size={30} color="#fff" />
      </Pressable>

      <Pressable style={styles.action} onPress={onPressShare} hitSlop={8}>
        <Ionicons name="arrow-redo" size={30} color="#fff" />
        <Text style={styles.actionLabel}>{formatCount(shareCount)}</Text>
      </Pressable>

      {soundTitle ? (
        <View style={styles.soundDisc}>
          <Ionicons name="musical-notes" size={16} color="#fff" />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: 'center', gap: 18 },
  avatarWrap: { alignItems: 'center' },
  avatar: { width: 48, height: 48, borderRadius: 24, borderWidth: 1.5, borderColor: '#fff', backgroundColor: colors.surface },
  followBadge: {
    marginTop: -10,
    backgroundColor: colors.accent,
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  action: { alignItems: 'center', gap: 4 },
  actionLabel: { color: '#fff', fontSize: 12, fontWeight: '600' },
  soundDisc: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
});
