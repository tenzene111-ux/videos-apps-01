import React, { useState } from 'react';
import { StyleSheet, View, Text, TextInput, Pressable, ScrollView, ActivityIndicator, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useVideoPlayer, VideoView } from 'expo-video';
import * as VideoThumbnails from 'expo-video-thumbnails';
import { Ionicons } from '@expo/vector-icons';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../../navigation/types';
import { useAuth } from '../../context/AuthContext';
import { uploadVideo, uploadThumbnail } from '../../services/storage';
import { createVideo } from '../../services/videos';
import { colors, filterPresets } from '../../constants/theme';
import type { VideoFilterName } from '../../types/database';

type Props = NativeStackScreenProps<RootStackParamList, 'CreatePreview'>;

export default function CreatePreviewScreen({ route, navigation }: Props) {
  const { uri, durationSeconds } = route.params;
  const { profile } = useAuth();
  const player = useVideoPlayer(uri, (p) => {
    p.loop = true;
    p.play();
  });

  const [caption, setCaption] = useState('');
  const [filter, setFilter] = useState<VideoFilterName>('normal');
  const [allowComments, setAllowComments] = useState(true);
  const [allowDuet, setAllowDuet] = useState(true);
  const [visibility, setVisibility] = useState<'public' | 'followers' | 'private'>('public');
  const [posting, setPosting] = useState(false);

  const activeFilter = filterPresets.find((f) => f.key === filter);

  const handlePost = async () => {
    if (!profile) return;
    setPosting(true);
    try {
      const videoUrl = await uploadVideo(profile.id, uri);

      let thumbnailUrl: string | undefined;
      try {
        const { uri: thumbUri } = await VideoThumbnails.getThumbnailAsync(uri, { time: 500 });
        thumbnailUrl = await uploadThumbnail(profile.id, thumbUri);
      } catch {
        // thumbnail generation is best-effort
      }

      await createVideo({
        ownerId: profile.id,
        videoUrl,
        thumbnailUrl,
        caption,
        durationSeconds,
        filter,
        allowComments,
        allowDuet,
        visibility,
      });

      navigation.popToTop();
    } catch (err: any) {
      Alert.alert('Could not post video', err.message ?? 'Please try again.');
    } finally {
      setPosting(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Pressable onPress={() => navigation.goBack()} hitSlop={10}>
          <Ionicons name="arrow-back" size={24} color={colors.text} />
        </Pressable>
        <Text style={styles.headerTitle}>New post</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.previewRow}>
          <View style={styles.previewBox}>
            <VideoView player={player} style={StyleSheet.absoluteFill} contentFit="cover" nativeControls={false} />
            {activeFilter?.overlay && (
              <View
                pointerEvents="none"
                style={[StyleSheet.absoluteFill, { backgroundColor: activeFilter.overlay, opacity: activeFilter.opacity }]}
              />
            )}
          </View>
          <TextInput
            style={styles.captionInput}
            placeholder="Describe your video... #hashtags"
            placeholderTextColor={colors.textDim}
            multiline
            value={caption}
            onChangeText={setCaption}
          />
        </View>

        <Text style={styles.sectionLabel}>Filter</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterRow}>
          {filterPresets.map((preset) => (
            <Pressable
              key={preset.key}
              style={[styles.filterChip, filter === preset.key && styles.filterChipActive]}
              onPress={() => setFilter(preset.key as VideoFilterName)}
            >
              <Text style={[styles.filterChipText, filter === preset.key && styles.filterChipTextActive]}>
                {preset.label}
              </Text>
            </Pressable>
          ))}
        </ScrollView>

        <View style={styles.optionRow}>
          <Text style={styles.optionLabel}>Allow comments</Text>
          <Pressable onPress={() => setAllowComments((v) => !v)}>
            <Ionicons name={allowComments ? 'toggle' : 'toggle-outline'} size={36} color={allowComments ? colors.accent : colors.textDim} />
          </Pressable>
        </View>
        <View style={styles.optionRow}>
          <Text style={styles.optionLabel}>Allow duet</Text>
          <Pressable onPress={() => setAllowDuet((v) => !v)}>
            <Ionicons name={allowDuet ? 'toggle' : 'toggle-outline'} size={36} color={allowDuet ? colors.accent : colors.textDim} />
          </Pressable>
        </View>

        <Text style={styles.sectionLabel}>Who can watch</Text>
        <View style={styles.visibilityRow}>
          {(['public', 'followers', 'private'] as const).map((option) => (
            <Pressable
              key={option}
              style={[styles.filterChip, visibility === option && styles.filterChipActive]}
              onPress={() => setVisibility(option)}
            >
              <Text style={[styles.filterChipText, visibility === option && styles.filterChipTextActive]}>
                {option === 'public' ? 'Everyone' : option === 'followers' ? 'Followers' : 'Only me'}
              </Text>
            </Pressable>
          ))}
        </View>
      </ScrollView>

      <Pressable style={styles.postButton} onPress={handlePost} disabled={posting}>
        {posting ? <ActivityIndicator color="#fff" /> : <Text style={styles.postButtonText}>Post</Text>}
      </Pressable>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  headerTitle: { color: colors.text, fontWeight: '700', fontSize: 16 },
  content: { padding: 16, gap: 16 },
  previewRow: { flexDirection: 'row', gap: 12 },
  previewBox: { width: 100, height: 160, borderRadius: 12, overflow: 'hidden', backgroundColor: colors.surfaceAlt },
  captionInput: { flex: 1, color: colors.text, fontSize: 15, textAlignVertical: 'top' },
  sectionLabel: { color: colors.textDim, fontWeight: '600', fontSize: 13, textTransform: 'uppercase' },
  filterRow: { flexDirection: 'row' },
  filterChip: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 8,
    marginRight: 8,
  },
  filterChipActive: { backgroundColor: colors.accent, borderColor: colors.accent },
  filterChipText: { color: colors.text, fontSize: 13, fontWeight: '600' },
  filterChipTextActive: { color: '#fff' },
  optionRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  optionLabel: { color: colors.text, fontSize: 15 },
  visibilityRow: { flexDirection: 'row', gap: 8 },
  postButton: {
    backgroundColor: colors.accent,
    marginHorizontal: 16,
    marginBottom: 16,
    paddingVertical: 16,
    borderRadius: 30,
    alignItems: 'center',
  },
  postButtonText: { color: '#fff', fontWeight: '700', fontSize: 16 },
});
