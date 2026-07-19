import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, View, Text, TextInput, Pressable, FlatList, KeyboardAvoidingView, Platform, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LiveKitRoom, useTracks, VideoTrack } from '@livekit/react-native';
import { Track } from 'livekit-client';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../../navigation/types';
import { useAuth } from '../../context/AuthContext';
import { fetchLiveStreams, fetchLiveChat, sendLiveChatMessage, subscribeToLiveChat, fetchLiveKitToken } from '../../services/live';
import type { LiveStream, LiveStreamMessage } from '../../types/database';
import { colors } from '../../constants/theme';

type Props = NativeStackScreenProps<RootStackParamList, 'WatchLive'>;

export default function WatchLiveScreen({ route, navigation }: Props) {
  const { streamId } = route.params;
  const { profile } = useAuth();
  const [stream, setStream] = useState<LiveStream | null>(null);
  const [connection, setConnection] = useState<{ token: string; url: string } | null>(null);
  const [chat, setChat] = useState<LiveStreamMessage[]>([]);
  const [text, setText] = useState('');
  const listRef = useRef<FlatList>(null);

  useEffect(() => {
    fetchLiveStreams().then((streams) => {
      const found = streams.find((s) => s.id === streamId) ?? null;
      setStream(found);
      if (found) fetchLiveKitToken(found.room_name, false).then(setConnection);
    });
    fetchLiveChat(streamId).then(setChat);
    const unsubscribe = subscribeToLiveChat(streamId, (m) => setChat((prev) => [...prev, m]));
    return unsubscribe;
  }, [streamId]);

  const handleSend = async () => {
    if (!text.trim() || !profile) return;
    const body = text.trim();
    setText('');
    await sendLiveChatMessage(streamId, profile.id, body);
  };

  if (!stream || !connection) {
    return (
      <SafeAreaView style={styles.loading}>
        <ActivityIndicator color="#fff" />
      </SafeAreaView>
    );
  }

  return (
    <LiveKitRoom serverUrl={connection.url} token={connection.token} connect audio={false} video={false}>
      <View style={styles.container}>
        <ViewerVideo />

        <SafeAreaView style={styles.topBar}>
          <Pressable onPress={() => navigation.goBack()} hitSlop={10}>
            <Ionicons name="chevron-down" size={28} color="#fff" />
          </Pressable>
          <View style={styles.hostBadge}>
            <Text style={styles.hostBadgeText}>@{stream.host?.username}</Text>
          </View>
          <View style={{ width: 28 }} />
        </SafeAreaView>

        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.bottomArea}>
          <FlatList
            ref={listRef}
            data={chat.slice(-30)}
            keyExtractor={(item) => item.id}
            style={styles.chatList}
            onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: true })}
            renderItem={({ item }) => (
              <Text style={styles.chatMessage}>
                <Text style={styles.chatUser}>@{item.user?.username} </Text>
                {item.body}
              </Text>
            )}
          />
          <View style={styles.inputRow}>
            <TextInput
              style={styles.input}
              placeholder="Say something..."
              placeholderTextColor="rgba(255,255,255,0.6)"
              value={text}
              onChangeText={setText}
            />
            <Pressable onPress={handleSend} hitSlop={10}>
              <Ionicons name="send" size={20} color="#fff" />
            </Pressable>
          </View>
        </KeyboardAvoidingView>
      </View>
    </LiveKitRoom>
  );
}

function ViewerVideo() {
  const tracks = useTracks([Track.Source.Camera]);
  const hostTrack = tracks[0];
  return hostTrack ? (
    <VideoTrack trackRef={hostTrack} style={StyleSheet.absoluteFill} />
  ) : (
    <View style={[StyleSheet.absoluteFill, styles.waitingContainer]}>
      <ActivityIndicator color="#fff" />
      <Text style={styles.waitingText}>Connecting to stream...</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  loading: { flex: 1, backgroundColor: '#000', alignItems: 'center', justifyContent: 'center' },
  waitingContainer: { alignItems: 'center', justifyContent: 'center', gap: 12 },
  waitingText: { color: colors.textDim },
  topBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16 },
  hostBadge: { backgroundColor: 'rgba(0,0,0,0.4)', borderRadius: 16, paddingHorizontal: 12, paddingVertical: 6 },
  hostBadgeText: { color: '#fff', fontWeight: '700', fontSize: 13 },
  bottomArea: { position: 'absolute', bottom: 0, left: 0, right: 0, paddingBottom: 12 },
  chatList: { maxHeight: 200, paddingHorizontal: 16 },
  chatMessage: { color: '#fff', fontSize: 13, marginBottom: 4 },
  chatUser: { fontWeight: '700' },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginHorizontal: 16,
    marginTop: 8,
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  input: { flex: 1, color: '#fff' },
});
