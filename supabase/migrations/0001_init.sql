-- TokFlow core schema
-- Run with: supabase db push  (or paste into the SQL editor in the Supabase dashboard)

create extension if not exists "uuid-ossp";
create extension if not exists pg_trgm;

-- ---------------------------------------------------------------------------
-- profiles
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique not null,
  display_name text,
  bio text default '',
  avatar_url text,
  is_private boolean not null default false,
  is_verified boolean not null default false,
  follower_count int not null default 0,
  following_count int not null default 0,
  video_count int not null default 0,
  like_count int not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists profiles_username_idx on public.profiles using gin (username gin_trgm_ops);

-- ---------------------------------------------------------------------------
-- sounds (music/audio that videos can be tagged with, TikTok "use this sound")
-- ---------------------------------------------------------------------------
create table if not exists public.sounds (
  id uuid primary key default uuid_generate_v4(),
  title text not null,
  artist text,
  audio_url text not null,
  cover_url text,
  duration_seconds numeric,
  created_by uuid references public.profiles(id) on delete set null,
  usage_count int not null default 0,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- hashtags
-- ---------------------------------------------------------------------------
create table if not exists public.hashtags (
  id uuid primary key default uuid_generate_v4(),
  tag text unique not null,
  usage_count int not null default 0
);

-- ---------------------------------------------------------------------------
-- videos
-- ---------------------------------------------------------------------------
create table if not exists public.videos (
  id uuid primary key default uuid_generate_v4(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  caption text default '',
  video_url text not null,
  thumbnail_url text,
  duration_seconds numeric,
  width int,
  height int,
  sound_id uuid references public.sounds(id) on delete set null,
  filter text default 'normal',
  visibility text not null default 'public' check (visibility in ('public', 'followers', 'private')),
  allow_comments boolean not null default true,
  allow_duet boolean not null default true,
  like_count int not null default 0,
  comment_count int not null default 0,
  share_count int not null default 0,
  view_count int not null default 0,
  status text not null default 'ready' check (status in ('processing', 'ready', 'failed')),
  created_at timestamptz not null default now()
);

create index if not exists videos_owner_idx on public.videos (owner_id, created_at desc);
create index if not exists videos_feed_idx on public.videos (visibility, created_at desc);

create table if not exists public.video_hashtags (
  video_id uuid references public.videos(id) on delete cascade,
  hashtag_id uuid references public.hashtags(id) on delete cascade,
  primary key (video_id, hashtag_id)
);

-- ---------------------------------------------------------------------------
-- social graph
-- ---------------------------------------------------------------------------
create table if not exists public.follows (
  follower_id uuid not null references public.profiles(id) on delete cascade,
  following_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower_id, following_id),
  check (follower_id <> following_id)
);

create table if not exists public.likes (
  user_id uuid not null references public.profiles(id) on delete cascade,
  video_id uuid not null references public.videos(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, video_id)
);

create table if not exists public.comments (
  id uuid primary key default uuid_generate_v4(),
  video_id uuid not null references public.videos(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  parent_id uuid references public.comments(id) on delete cascade,
  body text not null,
  like_count int not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists comments_video_idx on public.comments (video_id, created_at desc);

create table if not exists public.comment_likes (
  user_id uuid not null references public.profiles(id) on delete cascade,
  comment_id uuid not null references public.comments(id) on delete cascade,
  primary key (user_id, comment_id)
);

create table if not exists public.saved_videos (
  user_id uuid not null references public.profiles(id) on delete cascade,
  video_id uuid not null references public.videos(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, video_id)
);

-- ---------------------------------------------------------------------------
-- direct messages
-- ---------------------------------------------------------------------------
create table if not exists public.conversations (
  id uuid primary key default uuid_generate_v4(),
  is_group boolean not null default false,
  title text,
  created_at timestamptz not null default now(),
  last_message_at timestamptz not null default now()
);

create table if not exists public.conversation_members (
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  last_read_at timestamptz not null default now(),
  primary key (conversation_id, user_id)
);

create table if not exists public.messages (
  id uuid primary key default uuid_generate_v4(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  body text,
  video_id uuid references public.videos(id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists messages_conversation_idx on public.messages (conversation_id, created_at desc);

-- ---------------------------------------------------------------------------
-- notifications
-- ---------------------------------------------------------------------------
create table if not exists public.notifications (
  id uuid primary key default uuid_generate_v4(),
  recipient_id uuid not null references public.profiles(id) on delete cascade,
  actor_id uuid references public.profiles(id) on delete cascade,
  type text not null check (type in ('like', 'comment', 'follow', 'mention', 'live')),
  video_id uuid references public.videos(id) on delete cascade,
  comment_id uuid references public.comments(id) on delete cascade,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists notifications_recipient_idx on public.notifications (recipient_id, created_at desc);

-- ---------------------------------------------------------------------------
-- live streaming
-- ---------------------------------------------------------------------------
create table if not exists public.live_streams (
  id uuid primary key default uuid_generate_v4(),
  host_id uuid not null references public.profiles(id) on delete cascade,
  room_name text not null unique,
  title text default '',
  status text not null default 'live' check (status in ('live', 'ended')),
  viewer_count int not null default 0,
  started_at timestamptz not null default now(),
  ended_at timestamptz
);

create table if not exists public.live_stream_messages (
  id uuid primary key default uuid_generate_v4(),
  stream_id uuid not null references public.live_streams(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  body text not null,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- counter trigger functions
-- ---------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, username, display_name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'username', 'user_' || substr(new.id::text, 1, 8)),
    coalesce(new.raw_user_meta_data->>'display_name', new.raw_user_meta_data->>'username')
  );
  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

create or replace function public.handle_follow_change()
returns trigger as $$
begin
  if tg_op = 'INSERT' then
    update public.profiles set following_count = following_count + 1 where id = new.follower_id;
    update public.profiles set follower_count = follower_count + 1 where id = new.following_id;
    insert into public.notifications (recipient_id, actor_id, type) values (new.following_id, new.follower_id, 'follow');
  elsif tg_op = 'DELETE' then
    update public.profiles set following_count = greatest(following_count - 1, 0) where id = old.follower_id;
    update public.profiles set follower_count = greatest(follower_count - 1, 0) where id = old.following_id;
  end if;
  return null;
end;
$$ language plpgsql security definer;

drop trigger if exists on_follow_change on public.follows;
create trigger on_follow_change
  after insert or delete on public.follows
  for each row execute procedure public.handle_follow_change();

create or replace function public.handle_like_change()
returns trigger as $$
begin
  if tg_op = 'INSERT' then
    update public.videos set like_count = like_count + 1 where id = new.video_id;
    update public.profiles set like_count = like_count + 1
      where id = (select owner_id from public.videos where id = new.video_id);
    insert into public.notifications (recipient_id, actor_id, type, video_id)
      select owner_id, new.user_id, 'like', new.video_id from public.videos where id = new.video_id and owner_id <> new.user_id;
  elsif tg_op = 'DELETE' then
    update public.videos set like_count = greatest(like_count - 1, 0) where id = old.video_id;
    update public.profiles set like_count = greatest(like_count - 1, 0)
      where id = (select owner_id from public.videos where id = old.video_id);
  end if;
  return null;
end;
$$ language plpgsql security definer;

drop trigger if exists on_like_change on public.likes;
create trigger on_like_change
  after insert or delete on public.likes
  for each row execute procedure public.handle_like_change();

create or replace function public.handle_comment_change()
returns trigger as $$
begin
  if tg_op = 'INSERT' then
    update public.videos set comment_count = comment_count + 1 where id = new.video_id;
    insert into public.notifications (recipient_id, actor_id, type, video_id, comment_id)
      select owner_id, new.user_id, 'comment', new.video_id, new.id from public.videos where id = new.video_id and owner_id <> new.user_id;
  elsif tg_op = 'DELETE' then
    update public.videos set comment_count = greatest(comment_count - 1, 0) where id = old.video_id;
  end if;
  return null;
end;
$$ language plpgsql security definer;

drop trigger if exists on_comment_change on public.comments;
create trigger on_comment_change
  after insert or delete on public.comments
  for each row execute procedure public.handle_comment_change();

create or replace function public.handle_video_change()
returns trigger as $$
begin
  if tg_op = 'INSERT' then
    update public.profiles set video_count = video_count + 1 where id = new.owner_id;
  elsif tg_op = 'DELETE' then
    update public.profiles set video_count = greatest(video_count - 1, 0) where id = old.owner_id;
  end if;
  return null;
end;
$$ language plpgsql security definer;

drop trigger if exists on_video_change on public.videos;
create trigger on_video_change
  after insert or delete on public.videos
  for each row execute procedure public.handle_video_change();

create or replace function public.touch_conversation()
returns trigger as $$
begin
  update public.conversations set last_message_at = new.created_at where id = new.conversation_id;
  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists on_message_insert on public.messages;
create trigger on_message_insert
  after insert on public.messages
  for each row execute procedure public.touch_conversation();

create or replace function public.increment_view_count(video_id_input uuid)
returns void as $$
begin
  update public.videos set view_count = view_count + 1 where id = video_id_input;
end;
$$ language plpgsql security definer;

create or replace function public.increment_hashtag_usage(tag_id uuid)
returns void as $$
begin
  update public.hashtags set usage_count = usage_count + 1 where id = tag_id;
end;
$$ language plpgsql security definer;

-- ---------------------------------------------------------------------------
-- row level security
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.videos enable row level security;
alter table public.follows enable row level security;
alter table public.likes enable row level security;
alter table public.comments enable row level security;
alter table public.comment_likes enable row level security;
alter table public.saved_videos enable row level security;
alter table public.sounds enable row level security;
alter table public.hashtags enable row level security;
alter table public.video_hashtags enable row level security;
alter table public.conversations enable row level security;
alter table public.conversation_members enable row level security;
alter table public.messages enable row level security;
alter table public.notifications enable row level security;
alter table public.live_streams enable row level security;
alter table public.live_stream_messages enable row level security;

drop policy if exists "profiles are publicly readable" on public.profiles;
create policy "profiles are publicly readable" on public.profiles for select using (true);
drop policy if exists "users can update own profile" on public.profiles;
create policy "users can update own profile" on public.profiles for update using (auth.uid() = id);

drop policy if exists "public videos are readable" on public.videos;
create policy "public videos are readable" on public.videos for select
  using (visibility = 'public' or owner_id = auth.uid());
drop policy if exists "users can insert own videos" on public.videos;
create policy "users can insert own videos" on public.videos for insert with check (auth.uid() = owner_id);
drop policy if exists "users can update own videos" on public.videos;
create policy "users can update own videos" on public.videos for update using (auth.uid() = owner_id);
drop policy if exists "users can delete own videos" on public.videos;
create policy "users can delete own videos" on public.videos for delete using (auth.uid() = owner_id);

drop policy if exists "sounds are publicly readable" on public.sounds;
create policy "sounds are publicly readable" on public.sounds for select using (true);
drop policy if exists "users can add sounds" on public.sounds;
create policy "users can add sounds" on public.sounds for insert with check (auth.uid() = created_by);

drop policy if exists "hashtags are publicly readable" on public.hashtags;
create policy "hashtags are publicly readable" on public.hashtags for select using (true);
drop policy if exists "video_hashtags are publicly readable" on public.video_hashtags;
create policy "video_hashtags are publicly readable" on public.video_hashtags for select using (true);

drop policy if exists "follows are publicly readable" on public.follows;
create policy "follows are publicly readable" on public.follows for select using (true);
drop policy if exists "users can follow" on public.follows;
create policy "users can follow" on public.follows for insert with check (auth.uid() = follower_id);
drop policy if exists "users can unfollow" on public.follows;
create policy "users can unfollow" on public.follows for delete using (auth.uid() = follower_id);

drop policy if exists "likes are publicly readable" on public.likes;
create policy "likes are publicly readable" on public.likes for select using (true);
drop policy if exists "users can like" on public.likes;
create policy "users can like" on public.likes for insert with check (auth.uid() = user_id);
drop policy if exists "users can unlike" on public.likes;
create policy "users can unlike" on public.likes for delete using (auth.uid() = user_id);

drop policy if exists "comments are publicly readable" on public.comments;
create policy "comments are publicly readable" on public.comments for select using (true);
drop policy if exists "users can comment" on public.comments;
create policy "users can comment" on public.comments for insert with check (auth.uid() = user_id);
drop policy if exists "users can delete own comments" on public.comments;
create policy "users can delete own comments" on public.comments for delete using (auth.uid() = user_id);

drop policy if exists "comment_likes are publicly readable" on public.comment_likes;
create policy "comment_likes are publicly readable" on public.comment_likes for select using (true);
drop policy if exists "users can like comments" on public.comment_likes;
create policy "users can like comments" on public.comment_likes for insert with check (auth.uid() = user_id);
drop policy if exists "users can unlike comments" on public.comment_likes;
create policy "users can unlike comments" on public.comment_likes for delete using (auth.uid() = user_id);

drop policy if exists "users manage own saved videos" on public.saved_videos;
create policy "users manage own saved videos" on public.saved_videos for all using (auth.uid() = user_id);

drop policy if exists "members can read their conversations" on public.conversations;
create policy "members can read their conversations" on public.conversations for select
  using (exists (select 1 from public.conversation_members m where m.conversation_id = id and m.user_id = auth.uid()));
drop policy if exists "users can create conversations" on public.conversations;
create policy "users can create conversations" on public.conversations for insert with check (true);

drop policy if exists "members can read membership" on public.conversation_members;
create policy "members can read membership" on public.conversation_members for select
  using (exists (select 1 from public.conversation_members m2 where m2.conversation_id = conversation_id and m2.user_id = auth.uid()));
drop policy if exists "users can join as themself" on public.conversation_members;
create policy "users can join as themself" on public.conversation_members for insert with check (auth.uid() = user_id);

drop policy if exists "members can read messages" on public.messages;
create policy "members can read messages" on public.messages for select
  using (exists (select 1 from public.conversation_members m where m.conversation_id = messages.conversation_id and m.user_id = auth.uid()));
drop policy if exists "members can send messages" on public.messages;
create policy "members can send messages" on public.messages for insert
  with check (auth.uid() = sender_id and exists (
    select 1 from public.conversation_members m where m.conversation_id = messages.conversation_id and m.user_id = auth.uid()
  ));

drop policy if exists "users read own notifications" on public.notifications;
create policy "users read own notifications" on public.notifications for select using (auth.uid() = recipient_id);
drop policy if exists "users update own notifications" on public.notifications;
create policy "users update own notifications" on public.notifications for update using (auth.uid() = recipient_id);
drop policy if exists "system can insert notifications" on public.notifications;
create policy "system can insert notifications" on public.notifications for insert with check (true);

drop policy if exists "live streams are publicly readable" on public.live_streams;
create policy "live streams are publicly readable" on public.live_streams for select using (true);
drop policy if exists "hosts manage own stream" on public.live_streams;
create policy "hosts manage own stream" on public.live_streams for all using (auth.uid() = host_id);

drop policy if exists "stream chat is publicly readable" on public.live_stream_messages;
create policy "stream chat is publicly readable" on public.live_stream_messages for select using (true);
drop policy if exists "users can send stream chat" on public.live_stream_messages;
create policy "users can send stream chat" on public.live_stream_messages for insert with check (auth.uid() = user_id);

-- ---------------------------------------------------------------------------
-- realtime
-- ---------------------------------------------------------------------------
do $$
begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'messages') then
    alter publication supabase_realtime add table public.messages;
  end if;
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'notifications') then
    alter publication supabase_realtime add table public.notifications;
  end if;
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'live_stream_messages') then
    alter publication supabase_realtime add table public.live_stream_messages;
  end if;
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'live_streams') then
    alter publication supabase_realtime add table public.live_streams;
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- storage buckets
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public) values ('videos', 'videos', true) on conflict (id) do nothing;
insert into storage.buckets (id, name, public) values ('thumbnails', 'thumbnails', true) on conflict (id) do nothing;
insert into storage.buckets (id, name, public) values ('avatars', 'avatars', true) on conflict (id) do nothing;
insert into storage.buckets (id, name, public) values ('sounds', 'sounds', true) on conflict (id) do nothing;

drop policy if exists "public read access to media" on storage.objects;
create policy "public read access to media" on storage.objects for select
  using (bucket_id in ('videos', 'thumbnails', 'avatars', 'sounds'));
drop policy if exists "authenticated users can upload media" on storage.objects;
create policy "authenticated users can upload media" on storage.objects for insert to authenticated
  with check (bucket_id in ('videos', 'thumbnails', 'avatars', 'sounds'));
drop policy if exists "users can update own media" on storage.objects;
create policy "users can update own media" on storage.objects for update to authenticated
  using (owner = auth.uid());
drop policy if exists "users can delete own media" on storage.objects;
create policy "users can delete own media" on storage.objects for delete to authenticated
  using (owner = auth.uid());
