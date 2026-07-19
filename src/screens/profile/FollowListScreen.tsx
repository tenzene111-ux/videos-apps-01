import React, { useEffect, useState } from 'react';
import { StyleSheet, View, Text, FlatList, Pressable, Image } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../../navigation/types';
import { fetchFollowers, fetchFollowing } from '../../services/social';
import type { Profile } from '../../types/database';
import { colors } from '../../constants/theme';

type Props = NativeStackScreenProps<RootStackParamList, 'FollowList'>;

export default function FollowListScreen({ route, navigation }: Props) {
  const { userId, mode } = route.params;
  const [users, setUsers] = useState<Profile[]>([]);

  useEffect(() => {
    navigation.setOptions({ title: mode === 'followers' ? 'Followers' : 'Following' });
    (mode === 'followers' ? fetchFollowers(userId) : fetchFollowing(userId)).then(setUsers);
  }, [userId, mode]);

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <FlatList
        data={users}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ padding: 16 }}
        ListEmptyComponent={<Text style={styles.empty}>Nobody here yet.</Text>}
        renderItem={({ item }) => (
          <Pressable style={styles.row} onPress={() => navigation.push('OtherProfile', { userId: item.id })}>
            <Image source={{ uri: item.avatar_url ?? undefined }} style={styles.avatar} />
            <View>
              <Text style={styles.username}>@{item.username}</Text>
              {item.display_name ? <Text style={styles.displayName}>{item.display_name}</Text> : null}
            </View>
          </Pressable>
        )}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  empty: { color: colors.textDim, textAlign: 'center', marginTop: 24 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 },
  avatar: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.surfaceAlt },
  username: { color: colors.text, fontWeight: '700', fontSize: 14 },
  displayName: { color: colors.textDim, fontSize: 12, marginTop: 2 },
});
