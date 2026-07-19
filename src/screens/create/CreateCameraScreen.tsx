import React, { useRef, useState } from 'react';
import { StyleSheet, View, Text, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CameraView, useCameraPermissions, useMicrophonePermissions } from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../../navigation/types';
import { colors } from '../../constants/theme';

type Props = NativeStackScreenProps<RootStackParamList, 'CreateCamera'>;

const MAX_DURATION_SECONDS = 60;

export default function CreateCameraScreen({ navigation }: Props) {
  const [cameraPermission, requestCameraPermission] = useCameraPermissions();
  const [micPermission, requestMicPermission] = useMicrophonePermissions();
  const [facing, setFacing] = useState<'front' | 'back'>('back');
  const [isRecording, setIsRecording] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const cameraRef = useRef<CameraView>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const startedAt = useRef<number>(0);

  if (!cameraPermission || !micPermission) {
    return <View style={styles.container} />;
  }

  if (!cameraPermission.granted || !micPermission.granted) {
    return (
      <SafeAreaView style={styles.permissionContainer}>
        <Text style={styles.permissionText}>TokFlow needs camera and microphone access to record videos.</Text>
        <Pressable
          style={styles.permissionButton}
          onPress={async () => {
            await requestCameraPermission();
            await requestMicPermission();
          }}
        >
          <Text style={styles.permissionButtonText}>Grant access</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  const stopRecording = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    setIsRecording(false);
    cameraRef.current?.stopRecording();
  };

  const startRecording = async () => {
    if (!cameraRef.current) return;
    setIsRecording(true);
    setElapsed(0);
    startedAt.current = Date.now();
    timerRef.current = setInterval(() => {
      const secs = (Date.now() - startedAt.current) / 1000;
      setElapsed(secs);
      if (secs >= MAX_DURATION_SECONDS) stopRecording();
    }, 100);

    try {
      const video = await cameraRef.current.recordAsync({ maxDuration: MAX_DURATION_SECONDS });
      if (video?.uri) {
        navigation.replace('CreatePreview', { uri: video.uri, durationSeconds: (Date.now() - startedAt.current) / 1000 });
      }
    } finally {
      if (timerRef.current) clearInterval(timerRef.current);
      setIsRecording(false);
    }
  };

  const pickFromLibrary = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['videos'],
      allowsEditing: true,
      videoMaxDuration: MAX_DURATION_SECONDS,
    });
    if (!result.canceled && result.assets[0]) {
      navigation.replace('CreatePreview', {
        uri: result.assets[0].uri,
        durationSeconds: result.assets[0].duration ? result.assets[0].duration / 1000 : 0,
      });
    }
  };

  const progress = Math.min(elapsed / MAX_DURATION_SECONDS, 1);

  return (
    <View style={styles.container}>
      <CameraView ref={cameraRef} style={StyleSheet.absoluteFill} facing={facing} mode="video" mute={false} />

      <SafeAreaView style={styles.topBar}>
        <Pressable onPress={() => navigation.goBack()} hitSlop={10}>
          <Ionicons name="close" size={30} color="#fff" />
        </Pressable>
        <Pressable onPress={() => setFacing((f) => (f === 'back' ? 'front' : 'back'))} hitSlop={10}>
          <Ionicons name="camera-reverse" size={28} color="#fff" />
        </Pressable>
      </SafeAreaView>

      <View style={styles.progressTrack}>
        <View style={[styles.progressFill, { width: `${progress * 100}%` }]} />
      </View>

      <SafeAreaView style={styles.bottomBar}>
        <Pressable style={styles.libraryButton} onPress={pickFromLibrary}>
          <Ionicons name="images" size={26} color="#fff" />
        </Pressable>

        <Pressable
          style={[styles.recordButton, isRecording && styles.recordButtonActive]}
          onPress={isRecording ? stopRecording : startRecording}
        >
          <View style={isRecording ? styles.recordSquare : styles.recordCircle} />
        </Pressable>

        <View style={{ width: 52 }} />
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  permissionContainer: { flex: 1, backgroundColor: colors.background, alignItems: 'center', justifyContent: 'center', padding: 24 },
  permissionText: { color: colors.text, textAlign: 'center', marginBottom: 20, fontSize: 15 },
  permissionButton: { backgroundColor: colors.accent, paddingHorizontal: 24, paddingVertical: 12, borderRadius: 24 },
  permissionButtonText: { color: '#fff', fontWeight: '700' },
  topBar: { position: 'absolute', top: 0, left: 0, right: 0, flexDirection: 'row', justifyContent: 'space-between', padding: 16 },
  progressTrack: { position: 'absolute', top: 96, left: 0, right: 0, height: 3, backgroundColor: 'rgba(255,255,255,0.3)' },
  progressFill: { height: 3, backgroundColor: colors.accent },
  bottomBar: {
    position: 'absolute',
    bottom: 24,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 32,
  },
  libraryButton: { width: 52, height: 52, alignItems: 'center', justifyContent: 'center' },
  recordButton: {
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 4,
    borderColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  recordButtonActive: { borderColor: colors.accent },
  recordCircle: { width: 62, height: 62, borderRadius: 31, backgroundColor: colors.accent },
  recordSquare: { width: 30, height: 30, borderRadius: 6, backgroundColor: colors.accent },
});
