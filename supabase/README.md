# Backend setup (Supabase)

## 1. Create a project

1. Create a free project at https://supabase.com.
2. Copy the **Project URL** and **anon public key** from Project Settings -> API.
3. In the app root, `cp .env.example .env` and fill in `EXPO_PUBLIC_SUPABASE_URL` / `EXPO_PUBLIC_SUPABASE_ANON_KEY`.

## 2. Apply the schema

Paste the contents of `supabase/migrations/0001_init.sql` into the Supabase SQL Editor and run it, or with the CLI:

```
supabase link --project-ref <your-project-ref>
supabase db push
```

This creates all tables (profiles, videos, likes, comments, follows, messages, notifications,
live_streams, ...), row-level security policies, triggers that keep counters (follower_count,
like_count, etc.) in sync, and the `videos` / `thumbnails` / `avatars` / `sounds` storage buckets.

## 3. Enable email auth

In Authentication -> Providers, make sure Email is enabled. For local development you can turn off
"Confirm email" so sign-up works immediately without checking an inbox.

## 4. Live streaming (LiveKit)

Live streaming uses [LiveKit](https://livekit.io) (WebRTC SFU) instead of building RTMP
infrastructure from scratch. The LiveKit API secret must never live on-device, so a Supabase Edge
Function (`supabase/functions/livekit-token`) mints short-lived join tokens server-side.

1. Create a free project at https://cloud.livekit.io (or self-host LiveKit).
2. Grab the API Key, API Secret, and WebSocket URL (`wss://...`).
3. Set them as Edge Function secrets:
   ```
   supabase secrets set LIVEKIT_API_KEY=... LIVEKIT_API_SECRET=... LIVEKIT_URL=wss://your-project.livekit.cloud
   ```
4. Deploy the function:
   ```
   supabase functions deploy livekit-token
   ```

Without this step, "Go LIVE" and watching a live stream will fail with a clear error telling you
LiveKit isn't configured.

## What's a simplified MVP vs. full TikTok parity

- **Video effects/filters** are implemented as color-tint overlays (see `src/constants/theme.ts`),
  not GPU shader-based AR effects/face filters — those need a native frame-processor pipeline
  (e.g. react-native-vision-camera + Skia) which is a substantial follow-up project on its own.
- **Sounds** are stored as metadata linking a video to a `sounds` row ("used this sound"), the same
  way TikTok surfaces sound attribution; actual client-side audio/video muxing during recording
  (replacing the captured mic audio with a licensed track) isn't implemented.
- **Recommendation ("For You") ranking** is recency-based, not a learned ranking model.
- **Duet/stitch** are not implemented (schema has an `allow_duet` flag reserved for this).
