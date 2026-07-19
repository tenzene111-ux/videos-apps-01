import { supabase } from '../lib/supabase';
import type { Conversation, Message } from '../types/database';

export async function fetchConversations(userId: string): Promise<Conversation[]> {
  const { data: memberships, error } = await supabase
    .from('conversation_members')
    .select('conversation_id, last_read_at, conversation:conversations(*)')
    .eq('user_id', userId);
  if (error) throw error;

  const conversations: Conversation[] = [];
  for (const m of memberships ?? []) {
    const conversation = (m as any).conversation as Conversation;
    if (!conversation) continue;

    const { data: others } = await supabase
      .from('conversation_members')
      .select('user:profiles(*)')
      .eq('conversation_id', conversation.id)
      .neq('user_id', userId)
      .limit(1);
    const otherMember = others?.[0] ? (others[0] as any).user : undefined;

    const { data: lastMessages } = await supabase
      .from('messages')
      .select('*')
      .eq('conversation_id', conversation.id)
      .order('created_at', { ascending: false })
      .limit(1);

    const { count: unreadCount } = await supabase
      .from('messages')
      .select('id', { count: 'exact', head: true })
      .eq('conversation_id', conversation.id)
      .gt('created_at', (m as any).last_read_at)
      .neq('sender_id', userId);

    conversations.push({
      ...conversation,
      other_member: otherMember,
      last_message: lastMessages?.[0],
      unread_count: unreadCount ?? 0,
    });
  }

  return conversations.sort(
    (a, b) => new Date(b.last_message_at).getTime() - new Date(a.last_message_at).getTime()
  );
}

export async function findOrCreateDirectConversation(userId: string, otherUserId: string) {
  const { data: mine } = await supabase.from('conversation_members').select('conversation_id').eq('user_id', userId);
  const { data: theirs } = await supabase
    .from('conversation_members')
    .select('conversation_id')
    .eq('user_id', otherUserId);

  const mineIds = new Set((mine ?? []).map((r) => r.conversation_id));
  const shared = (theirs ?? []).map((r) => r.conversation_id).find((id) => mineIds.has(id));
  if (shared) return shared as string;

  const { data: conversation, error } = await supabase.from('conversations').insert({ is_group: false }).select().single();
  if (error) throw error;

  await supabase.from('conversation_members').insert([
    { conversation_id: conversation.id, user_id: userId },
    { conversation_id: conversation.id, user_id: otherUserId },
  ]);

  return conversation.id as string;
}

export async function fetchMessages(conversationId: string) {
  const { data, error } = await supabase
    .from('messages')
    .select('*, sender:profiles(*)')
    .eq('conversation_id', conversationId)
    .order('created_at', { ascending: true });
  if (error) throw error;
  return data as Message[];
}

export async function sendMessage(conversationId: string, senderId: string, body: string) {
  const { data, error } = await supabase
    .from('messages')
    .insert({ conversation_id: conversationId, sender_id: senderId, body })
    .select('*, sender:profiles(*)')
    .single();
  if (error) throw error;
  return data as Message;
}

export function subscribeToConversation(conversationId: string, onMessage: (message: Message) => void) {
  const channel = supabase
    .channel(`conversation:${conversationId}`)
    .on(
      'postgres_changes',
      { event: 'INSERT', schema: 'public', table: 'messages', filter: `conversation_id=eq.${conversationId}` },
      (payload) => onMessage(payload.new as Message)
    )
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}

export async function markConversationRead(conversationId: string, userId: string) {
  await supabase
    .from('conversation_members')
    .update({ last_read_at: new Date().toISOString() })
    .eq('conversation_id', conversationId)
    .eq('user_id', userId);
}
