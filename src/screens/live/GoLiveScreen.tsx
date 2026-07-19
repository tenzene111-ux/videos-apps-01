import React, { useEffect, useState } from 'react';
import { StyleSheet, View, Text, TextInput, Pressable, ActivityIndicator, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LiveKitRoom, useLocalParticipant, useTracks } from '@livekit/react-native';
import { Track } from 'livekit-client';
import { VideoTrack } from '@livekit/react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../../navigation/types';
import { useAuth } from '../../context/AuthContext';
import { startLiveStream, endLiveStream, fetchLiveKitToken } from '../../services/live';
import { colors } from '../../constants/theme';

type Props = NativeStackScreenProps<RootStackParamList, 'GoLive'>;

export default function GoLiveScreen({ navigation }: Props) {
  const { profile } = useAuth();
  const [title, setTitle] = useState('');
  const [starting, setStarting] = useState(false);
  const [session, setSession] = useState<{ streamId: string; token: string; url: string } | null>(null);

  const handleStart = async () => {
    if (!profile) return;
    setStarting(true);
    try {
      const stream = await startLiveStream(profile.id, title.trim() || `${profile.username}'s live`);
      const { token, url } = await fetchLiveKitToken(stream.room_name, true);
      setSession({ streamId: stream.id, token, url });
    } catch (err: any) {
      Alert.alert('Could not go live', err.message ?? 'Please make sure LiveKit is configured (see supabase/README.md).');
    } finally {
      setStarting(false);
    }
  };

  const handleEnd = async () => {
    if (session) await endLiveStream(session.streamId);
    navigation.goBack();
  };

  if (!session) {
    return (
      <SafeAreaView style={styles.setupContainer}>
        <Text style={styles.title}>Go LIVE</Text>
        <TextInput
          style={styles.input}
          placeholder="Give your live stream a title"
          placeholderTextColor={colors.textDim}
          value={title}
          onChangeText={setTitle}
        />
        <Pressable style={styles.startButton} onPress={handleStart} disabled={starting}>
          {starting ? <ActivityIndicator color="#fff" /> : <Text style={styles.startButtonText}>Start streaming</Text>}
        </Pressable>
        <Pressable onPress={() => navigation.goBack()} style={{ marginTop: 16 }}>
          <Text style={styles.cancelText}>Cancel</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  return (
    <LiveKitRoom serverUrl={session.url} token={session.token} connect audio video>
      <BroadcasterView onEnd={handleEnd} />
    </LiveKitRoom>
  );
}

function BroadcasterView({ onEnd }: { onEnd: () => void }) {
  const { localParticipant } = useLocalParticipant();
  const tracks = useTracks([Track.Source.Camera]).filter((t) => t.participant.identity === localParticipant?.identity);

  return (
    <View style={styles.liveContainer}>
      {tracks[0] ? (
        <VideoTrack trackRef={tracks[0]} style={StyleSheet.absoluteFill} />
      ) : (
        <View style={[StyleSheet.absoluteFill, styles.loadingCamera]}>
          <ActivityIndicator color="#fff" />
        </View>
      )}
      <SafeAreaView style={styles.liveTopBar}>
        <View style={styles.liveBadge}>
          <Text style={styles.liveBadgeText}>LIVE</Text>
        </View>
        <Pressable style={styles.endButton} onPress={onEnd}>
          <Text style={styles.endButtonText}>End</Text>
        </Pressable>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  setupContainer: { flex: 1, backgroundColor: colors.background, padding: 24, justifyContent: 'center' },
  title: { color: colors.text, fontSize: 26, fontWeight: '800', marginBottom: 24, textAlign: 'center' },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    color: colors.text,
    backgroundColor: colors.surface,
  },
  startButton: { backgroundColor: colors.accent, paddingVertical: 16, borderRadius: 30, alignItems: 'center', marginTop: 16 },
  startButtonText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  cancelText: { color: colors.textDim, textAlign: 'center' },
  liveContainer: { flex: 1, backgroundColor: '#000' },
  loadingCamera: { alignItems: 'center', justifyContent: 'center' },
  liveTopBar: { flexDirection: 'row', justifyContent: 'space-between', padding: 16 },
  liveBadge: { backgroundColor: colors.accent, borderRadius: 4, paddingHorizontal: 8, paddingVertical: 4 },
  liveBadgeText: { color: '#fff', fontWeight: '800', fontSize: 12 },
  endButton: { backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 20, paddingHorizontal: 16, paddingVertical: 6 },
  endButtonText: { color: '#fff', fontWeight: '700' },
});
