import type { Video } from '../types/database';

export type RootStackParamList = {
  MainTabs: undefined;
  Comments: { video: Video };
  Chat: { conversationId: string; title: string };
  OtherProfile: { userId: string };
  EditProfile: undefined;
  FollowList: { userId: string; mode: 'followers' | 'following' };
  CreateCamera: undefined;
  CreatePreview: { uri: string; durationSeconds: number };
  Live: undefined;
  GoLive: undefined;
  WatchLive: { streamId: string };
};

export type MainTabParamList = {
  Home: undefined;
  Discover: undefined;
  CreateTab: undefined;
  Inbox: undefined;
  Profile: undefined;
};

export type AuthStackParamList = {
  Welcome: undefined;
  Login: undefined;
  SignUp: undefined;
};
