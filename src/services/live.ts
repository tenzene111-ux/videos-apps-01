import { supabase } from '../lib/supabase';
import type { LiveStream, LiveStreamMessage } from '../types/database';

export async function fetchLiveStreams() {
  const { data, error } = await supabase
    .from('live_streams')
    .select('*, host:profiles(*)')
    .eq('status', 'live')
    .order('viewer_count', { ascending: false });
  if (error) throw error;
  return data as LiveStream[];
}

export async function startLiveStream(hostId: string, title: string) {
  const roomName = `live-${hostId}-${Date.now()}`;
  const { data, error } = await supabase
    .from('live_streams')
    .insert({ host_id: hostId, room_name: roomName, title, status: 'live' })
    .select()
    .single();
  if (error) throw error;
  return data as LiveStream;
}

export async function endLiveStream(streamId: string) {
  const { error } = await supabase
    .from('live_streams')
    .update({ status: 'ended', ended_at: new Date().toISOString() })
    .eq('id', streamId);
  if (error) throw error;
}

export async function fetchLiveChat(streamId: string) {
  const { data, error } = await supabase
    .from('live_stream_messages')
    .select('*, user:profiles(*)')
    .eq('stream_id', streamId)
    .order('created_at', { ascending: true })
    .limit(200);
  if (error) throw error;
  return data as LiveStreamMessage[];
}

export async function sendLiveChatMessage(streamId: string, userId: string, body: string) {
  const { error } = await supabase.from('live_stream_messages').insert({ stream_id: streamId, user_id: userId, body });
  if (error) throw error;
}

export function subscribeToLiveChat(streamId: string, onMessage: (message: LiveStreamMessage) => void) {
  const channel = supabase
    .channel(`live-chat:${streamId}`)
    .on(
      'postgres_changes',
      { event: 'INSERT', schema: 'public', table: 'live_stream_messages', filter: `stream_id=eq.${streamId}` },
      (payload) => onMessage(payload.new as LiveStreamMessage)
    )
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}

/** Requests a short-lived LiveKit access token from the `livekit-token` Edge Function. */
export async function fetchLiveKitToken(room: string, canPublish: boolean) {
  const { data, error } = await supabase.functions.invoke('livekit-token', {
    body: { room, canPublish },
  });
  if (error) throw error;
  return data as { token: string; url: string };
}
