import React, { useEffect, useState } from 'react';
import {
  StyleSheet,
  View,
  Text,
  FlatList,
  TextInput,
  Pressable,
  KeyboardAvoidingView,
  Platform,
  Image,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../../navigation/types';
import { useAuth } from '../../context/AuthContext';
import { fetchComments, postComment } from '../../services/videos';
import type { Comment } from '../../types/database';
import { colors } from '../../constants/theme';

type Props = NativeStackScreenProps<RootStackParamList, 'Comments'>;

export default function CommentsScreen({ route, navigation }: Props) {
  const { video } = route.params;
  const { profile } = useAuth();
  const [comments, setComments] = useState<Comment[]>([]);
  const [loading, setLoading] = useState(true);
  const [text, setText] = useState('');
  const [posting, setPosting] = useState(false);

  useEffect(() => {
    fetchComments(video.id)
      .then((data) => setComments(data as Comment[]))
      .finally(() => setLoading(false));
  }, [video.id]);

  const handlePost = async () => {
    if (!text.trim() || !profile) return;
    setPosting(true);
    try {
      const created = await postComment(video.id, profile.id, text.trim());
      setComments((c) => [...c, created as Comment]);
      setText('');
    } finally {
      setPosting(false);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>{comments.length} comments</Text>
        <Pressable onPress={() => navigation.goBack()} hitSlop={10}>
          <Ionicons name="close" size={26} color={colors.text} />
        </Pressable>
      </View>

      {loading ? (
        <ActivityIndicator color="#fff" style={{ marginTop: 24 }} />
      ) : (
        <FlatList
          data={comments}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          ListEmptyComponent={<Text style={styles.empty}>No comments yet. Say something!</Text>}
          renderItem={({ item }) => (
            <View style={styles.commentRow}>
              <Image source={{ uri: item.user?.avatar_url ?? undefined }} style={styles.avatar} />
              <View style={styles.commentBody}>
                <Text style={styles.commentUser}>@{item.user?.username}</Text>
                <Text style={styles.commentText}>{item.body}</Text>
              </View>
            </View>
          )}
        />
      )}

      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.inputRow}>
          <TextInput
            style={styles.input}
            placeholder="Add comment..."
            placeholderTextColor={colors.textDim}
            value={text}
            onChangeText={setText}
          />
          <Pressable onPress={handlePost} disabled={posting || !text.trim()} hitSlop={10}>
            <Ionicons name="send" size={22} color={text.trim() ? colors.accent : colors.textDim} />
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.surface },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  headerTitle: { color: colors.text, fontWeight: '700', fontSize: 15 },
  list: { padding: 16, gap: 16 },
  empty: { color: colors.textDim, textAlign: 'center', marginTop: 24 },
  commentRow: { flexDirection: 'row', gap: 10 },
  avatar: { width: 36, height: 36, borderRadius: 18, backgroundColor: colors.surfaceAlt },
  commentBody: { flex: 1 },
  commentUser: { color: colors.textDim, fontSize: 12, marginBottom: 2 },
  commentText: { color: colors.text, fontSize: 14 },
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
