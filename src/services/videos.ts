import { supabase } from '../lib/supabase';
import type { Video, VideoFilterName } from '../types/database';

const VIDEO_SELECT = '*, owner:profiles!videos_owner_id_fkey(*), sound:sounds(*)';

export async function fetchForYouFeed(viewerId: string | undefined, cursor?: string, limit = 8) {
  let query = supabase
    .from('videos')
    .select(VIDEO_SELECT)
    .eq('visibility', 'public')
    .eq('status', 'ready')
    .order('created_at', { ascending: false })
    .limit(limit);

  if (cursor) query = query.lt('created_at', cursor);

  const { data, error } = await query;
  if (error) throw error;
  return attachViewerLikes(data as Video[], viewerId);
}

export async function fetchFollowingFeed(viewerId: string, cursor?: string, limit = 8) {
  const { data: follows } = await supabase.from('follows').select('following_id').eq('follower_id', viewerId);
  const ids = (follows ?? []).map((f) => f.following_id);
  if (ids.length === 0) return [];

  let query = supabase
    .from('videos')
    .select(VIDEO_SELECT)
    .in('owner_id', ids)
    .eq('status', 'ready')
    .order('created_at', { ascending: false })
    .limit(limit);

  if (cursor) query = query.lt('created_at', cursor);

  const { data, error } = await query;
  if (error) throw error;
  return attachViewerLikes(data as Video[], viewerId);
}

export async function fetchUserVideos(ownerId: string) {
  const { data, error } = await supabase
    .from('videos')
    .select(VIDEO_SELECT)
    .eq('owner_id', ownerId)
    .eq('status', 'ready')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data as Video[];
}

export async function fetchLikedVideos(userId: string) {
  const { data, error } = await supabase
    .from('likes')
    .select(`video:videos(${VIDEO_SELECT})`)
    .eq('user_id', userId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []).map((row: any) => row.video) as Video[];
}

export async function searchVideos(term: string) {
  const { data, error } = await supabase
    .from('videos')
    .select(VIDEO_SELECT)
    .ilike('caption', `%${term}%`)
    .eq('visibility', 'public')
    .order('like_count', { ascending: false })
    .limit(30);
  if (error) throw error;
  return data as Video[];
}

export async function searchProfiles(term: string) {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .or(`username.ilike.%${term}%,display_name.ilike.%${term}%`)
    .limit(20);
  if (error) throw error;
  return data;
}

async function attachViewerLikes(videos: Video[], viewerId?: string) {
  if (!viewerId || videos.length === 0) return videos;
  const ids = videos.map((v) => v.id);
  const { data } = await supabase.from('likes').select('video_id').eq('user_id', viewerId).in('video_id', ids);
  const likedSet = new Set((data ?? []).map((r) => r.video_id));
  return videos.map((v) => ({ ...v, viewer_has_liked: likedSet.has(v.id) }));
}

export interface CreateVideoInput {
  ownerId: string;
  videoUrl: string;
  thumbnailUrl?: string | null;
  caption: string;
  durationSeconds?: number;
  soundId?: string | null;
  filter: VideoFilterName;
  allowComments: boolean;
  allowDuet: boolean;
  visibility: 'public' | 'followers' | 'private';
}

export async function createVideo(input: CreateVideoInput) {
  const { data, error } = await supabase
    .from('videos')
    .insert({
      owner_id: input.ownerId,
      video_url: input.videoUrl,
      thumbnail_url: input.thumbnailUrl,
      caption: input.caption,
      duration_seconds: input.durationSeconds,
      sound_id: input.soundId,
      filter: input.filter,
      allow_comments: input.allowComments,
      allow_duet: input.allowDuet,
      visibility: input.visibility,
      status: 'ready',
    })
    .select()
    .single();
  if (error) throw error;

  const tags = Array.from(new Set((input.caption.match(/#[\w]+/g) ?? []).map((t) => t.slice(1).toLowerCase())));
  for (const tag of tags) {
    const { data: existing } = await supabase.from('hashtags').select('id').eq('tag', tag).maybeSingle();
    let hashtagId = existing?.id;
    if (!hashtagId) {
      const { data: inserted } = await supabase
        .from('hashtags')
        .insert({ tag, usage_count: 1 })
        .select('id')
        .single();
      hashtagId = inserted?.id;
    } else {
      await supabase.rpc('increment_hashtag_usage', { tag_id: hashtagId });
    }
    if (hashtagId) {
      await supabase.from('video_hashtags').insert({ video_id: data.id, hashtag_id: hashtagId }).select();
    }
  }

  return data as Video;
}

export async function deleteVideo(videoId: string) {
  const { error } = await supabase.from('videos').delete().eq('id', videoId);
  if (error) throw error;
}

export async function registerView(videoId: string) {
  await supabase.rpc('increment_view_count', { video_id_input: videoId });
}

export async function toggleLike(userId: string, videoId: string, isLiked: boolean) {
  if (isLiked) {
    const { error } = await supabase.from('likes').delete().eq('user_id', userId).eq('video_id', videoId);
    if (error) throw error;
  } else {
    const { error } = await supabase.from('likes').insert({ user_id: userId, video_id: videoId });
    if (error) throw error;
  }
}

export async function fetchComments(videoId: string) {
  const { data, error } = await supabase
    .from('comments')
    .select('*, user:profiles(*)')
    .eq('video_id', videoId)
    .order('created_at', { ascending: true });
  if (error) throw error;
  return data;
}

export async function postComment(videoId: string, userId: string, body: string, parentId?: string) {
  const { data, error } = await supabase
    .from('comments')
    .insert({ video_id: videoId, user_id: userId, body, parent_id: parentId ?? null })
    .select('*, user:profiles(*)')
    .single();
  if (error) throw error;
  return data;
}

export async function fetchTrendingHashtags() {
  const { data, error } = await supabase.from('hashtags').select('*').order('usage_count', { ascending: false }).limit(20);
  if (error) throw error;
  return data;
}

export async function fetchSounds() {
  const { data, error } = await supabase.from('sounds').select('*').order('usage_count', { ascending: false }).limit(50);
  if (error) throw error;
  return data;
}
