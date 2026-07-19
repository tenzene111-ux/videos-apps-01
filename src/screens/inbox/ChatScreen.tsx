import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, View, Text, FlatList, TextInput, Pressable, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../../navigation/types';
import { useAuth } from '../../context/AuthContext';
import { fetchMessages, sendMessage, subscribeToConversation, markConversationRead } from '../../services/messages';
import type { Message } from '../../types/database';
import { colors } from '../../constants/theme';

type Props = NativeStackScreenProps<RootStackParamList, 'Chat'>;

export default function ChatScreen({ route, navigation }: Props) {
  const { conversationId, title } = route.params;
  const { profile } = useAuth();
  const [messages, setMessages] = useState<Message[]>([]);
  const [text, setText] = useState('');
  const listRef = useRef<FlatList>(null);

  useEffect(() => {
    navigation.setOptions({ title: `@${title}` });
  }, [title, navigation]);

  useEffect(() => {
    fetchMessages(conversationId).then(setMessages);
    if (profile) markConversationRead(conversationId, profile.id);
    const unsubscribe = subscribeToConversation(conversationId, (message) => {
      setMessages((prev) => [...prev, message]);
      if (profile) markConversationRead(conversationId, profile.id);
    });
    return unsubscribe;
  }, [conversationId, profile?.id]);

  const handleSend = async () => {
    if (!text.trim() || !profile) return;
    const body = text.trim();
    setText('');
    await sendMessage(conversationId, profile.id, body);
  };

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <FlatList
        ref={listRef}
        data={messages}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: true })}
        renderItem={({ item }) => {
          const mine = item.sender_id === profile?.id;
          return (
            <View style={[styles.bubbleRow, mine && styles.bubbleRowMine]}>
              <View style={[styles.bubble, mine ? styles.bubbleMine : styles.bubbleTheirs]}>
                <Text style={styles.bubbleText}>{item.body}</Text>
              </View>
            </View>
          );
        }}
      />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.inputRow}>
          <TextInput
            style={styles.input}
            placeholder="Message"
            placeholderTextColor={colors.textDim}
            value={text}
            onChangeText={setText}
          />
          <Pressable onPress={handleSend} hitSlop={10}>
            <Ionicons name="send" size={22} color={text.trim() ? colors.accent : colors.textDim} />
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  list: { padding: 16, gap: 8 },
  bubbleRow: { flexDirection: 'row' },
  bubbleRowMine: { justifyContent: 'flex-end' },
  bubble: { maxWidth: '75%', borderRadius: 18, paddingHorizontal: 14, paddingVertical: 10 },
  bubbleMine: { backgroundColor: colors.accent },
  bubbleTheirs: { backgroundColor: colors.surfaceAlt },
  bubbleText: { color: '#fff', fontSize: 15 },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  input: {
    flex: 1,
    backgroundColor: colors.surfaceAlt,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 10,
    color: colors.text,
  },
});
