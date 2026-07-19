import React from 'react';
import { StyleSheet, Text, View, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { AuthStackParamList } from '../../navigation/types';
import { colors } from '../../constants/theme';

type Props = NativeStackScreenProps<AuthStackParamList, 'Welcome'>;

export default function WelcomeScreen({ navigation }: Props) {
  return (
    <LinearGradient colors={['#1c0f14', '#000000']} style={styles.container}>
      <SafeAreaView style={styles.container}>
        <View style={styles.content}>
          <Text style={styles.logo}>TokFlow</Text>
          <Text style={styles.tagline}>Watch, create, and go live.</Text>
        </View>
        <View style={styles.actions}>
          <Pressable style={styles.primaryButton} onPress={() => navigation.navigate('SignUp')}>
            <Text style={styles.primaryButtonText}>Create account</Text>
          </Pressable>
          <Pressable style={styles.secondaryButton} onPress={() => navigation.navigate('Login')}>
            <Text style={styles.secondaryButtonText}>Log in</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  logo: { fontSize: 40, fontWeight: '800', color: colors.text },
  tagline: { fontSize: 15, color: colors.textDim, marginTop: 8 },
  actions: { paddingHorizontal: 24, paddingBottom: 48, gap: 12 },
  primaryButton: { backgroundColor: colors.accent, paddingVertical: 16, borderRadius: 30, alignItems: 'center' },
  primaryButtonText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  secondaryButton: {
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: 16,
    borderRadius: 30,
    alignItems: 'center',
  },
  secondaryButtonText: { color: colors.text, fontSize: 16, fontWeight: '700' },
});
