export interface Profile {
  id: string;
  username: string;
  display_name: string | null;
  bio: string;
  avatar_url: string | null;
  is_private: boolean;
  is_verified: boolean;
  follower_count: number;
  following_count: number;
  video_count: number;
  like_count: number;
  created_at: string;
}

export interface Sound {
  id: string;
  title: string;
  artist: string | null;
  audio_url: string;
  cover_url: string | null;
  duration_seconds: number | null;
  usage_count: number;
}

export type VideoFilterName =
  | 'normal'
  | 'vivid'
  | 'mono'
  | 'warm'
  | 'cool'
  | 'vintage';

export interface Video {
  id: string;
  owner_id: string;
  caption: string;
  video_url: string;
  thumbnail_url: string | null;
  duration_seconds: number | null;
  width: number | null;
  height: number | null;
  sound_id: string | null;
  filter: VideoFilterName;
  visibility: 'public' | 'followers' | 'private';
  allow_comments: boolean;
  allow_duet: boolean;
  like_count: number;
  comment_count: number;
  share_count: number;
  view_count: number;
  status: 'processing' | 'ready' | 'failed';
  created_at: string;
  owner?: Profile;
  sound?: Sound | null;
  viewer_has_liked?: boolean;
}

export interface Comment {
  id: string;
  video_id: string;
  user_id: string;
  parent_id: string | null;
  body: string;
  like_count: number;
  created_at: string;
  user?: Profile;
}

export interface Conversation {
  id: string;
  is_group: boolean;
  title: string | null;
  created_at: string;
  last_message_at: string;
  other_member?: Profile;
  last_message?: Message;
  unread_count?: number;
}

export interface Message {
  id: string;
  conversation_id: string;
  sender_id: string;
  body: string | null;
  video_id: string | null;
  created_at: string;
  sender?: Profile;
}

export type NotificationType = 'like' | 'comment' | 'follow' | 'mention' | 'live';

export interface AppNotification {
  id: string;
  recipient_id: string;
  actor_id: string | null;
  type: NotificationType;
  video_id: string | null;
  comment_id: string | null;
  is_read: boolean;
  created_at: string;
  actor?: Profile;
  video?: Video;
}

export interface LiveStream {
  id: string;
  host_id: string;
  room_name: string;
  title: string;
  status: 'live' | 'ended';
  viewer_count: number;
  started_at: string;
  ended_at: string | null;
  host?: Profile;
}

export interface LiveStreamMessage {
  id: string;
  stream_id: string;
  user_id: string;
  body: string;
  created_at: string;
  user?: Profile;
}
