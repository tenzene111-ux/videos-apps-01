# TokFlow

A TikTok-style short video app built with Expo (React Native) and Supabase.

## Features

- Email auth (sign up / log in / log out)
- **Home** — For You / Following vertical swipeable video feed, like (double-tap), comment, share,
  save, follow
- **Discover** — search accounts and videos, trending hashtags
- **Create** — record video with the camera (front/back, up to 60s) or pick from the library, apply
  a color filter, write a caption with hashtags, pick who can watch/comment/duet, and post
- **Inbox** — activity notifications (likes/comments/follows) and realtime direct messages
- **Profile** — video grid, liked videos, followers/following lists, edit profile
- **Live** — go live and watch live streams with realtime chat, powered by LiveKit (WebRTC)

## Getting started

```
npm install
cp .env.example .env   # fill in your Supabase project URL + anon key
npm start
```

Then follow `supabase/README.md` to provision the database schema, storage buckets, and (optionally)
live streaming.

Requires a physical device or simulator with camera support for the Create/Live flows — Expo Go
works for most of the app, but a development build (`npx expo run:ios` / `run:android`) is needed
for LiveKit live streaming since it relies on native WebRTC modules.

## Project structure

```
src/
  components/feed/     # video feed item + like/comment/share sidebar
  context/              # auth session + profile context
  navigation/            # bottom tabs + root stack
  screens/               # one folder per tab/flow (auth, home, discover, create, inbox, profile, live)
  services/              # Supabase queries, grouped by domain (videos, social, messages, live, notifications)
  types/database.ts       # shared TS types mirroring the Supabase schema
supabase/
  migrations/0001_init.sql   # full schema, RLS policies, triggers, storage buckets
  functions/livekit-token/   # Edge Function that mints LiveKit access tokens
```

See `supabase/README.md` for what's a full implementation vs. a simplified MVP stand-in (video
filters, sounds, and feed ranking).
