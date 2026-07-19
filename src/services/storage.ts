import * as FileSystem from 'expo-file-system';
import { decode } from 'base64-arraybuffer';
import { supabase } from '../lib/supabase';

async function uploadFile(bucket: string, path: string, uri: string, contentType: string) {
  const base64 = await FileSystem.readAsStringAsync(uri, { encoding: FileSystem.EncodingType.Base64 });
  const { error } = await supabase.storage.from(bucket).upload(path, decode(base64), {
    contentType,
    upsert: true,
  });
  if (error) throw error;
  const { data } = supabase.storage.from(bucket).getPublicUrl(path);
  return data.publicUrl;
}

export function uploadVideo(userId: string, localUri: string) {
  const path = `${userId}/${Date.now()}.mp4`;
  return uploadFile('videos', path, localUri, 'video/mp4');
}

export function uploadThumbnail(userId: string, localUri: string) {
  const path = `${userId}/${Date.now()}.jpg`;
  return uploadFile('thumbnails', path, localUri, 'image/jpeg');
}

export function uploadAvatar(userId: string, localUri: string) {
  const path = `${userId}/avatar-${Date.now()}.jpg`;
  return uploadFile('avatars', path, localUri, 'image/jpeg');
}
