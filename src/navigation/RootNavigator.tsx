import React from 'react';
import { ActivityIndicator, View } from 'react-native';
import { NavigationContainer, DarkTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import type { RootStackParamList } from './types';
import { useAuth } from '../context/AuthContext';
import AuthStack from './AuthStack';
import MainTabs from './MainTabs';
import CommentsScreen from '../screens/home/CommentsScreen';
import ChatScreen from '../screens/inbox/ChatScreen';
import OtherProfileScreen from '../screens/profile/OtherProfileScreen';
import EditProfileScreen from '../screens/profile/EditProfileScreen';
import FollowListScreen from '../screens/profile/FollowListScreen';
import CreateCameraScreen from '../screens/create/CreateCameraScreen';
import CreatePreviewScreen from '../screens/create/CreatePreviewScreen';
import LiveScreen from '../screens/live/LiveScreen';
import GoLiveScreen from '../screens/live/GoLiveScreen';
import WatchLiveScreen from '../screens/live/WatchLiveScreen';
import { colors } from '../constants/theme';

const Stack = createNativeStackNavigator<RootStackParamList>();

const navTheme = {
  ...DarkTheme,
  colors: { ...DarkTheme.colors, background: colors.background, card: colors.background, border: colors.border },
};

export default function RootNavigator() {
  const { session, loading } = useAuth();

  if (loading) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator color="#fff" />
      </View>
    );
  }

  return (
    <NavigationContainer theme={navTheme}>
      {!session ? (
        <AuthStack />
      ) : (
        <Stack.Navigator screenOptions={{ headerShown: false }}>
          <Stack.Screen name="MainTabs" component={MainTabs} />
          <Stack.Screen name="Comments" component={CommentsScreen} options={{ presentation: 'modal' }} />
          <Stack.Screen name="Chat" component={ChatScreen} options={{ headerShown: true, title: '' }} />
          <Stack.Screen name="OtherProfile" component={OtherProfileScreen} options={{ headerShown: true, title: '' }} />
          <Stack.Screen name="EditProfile" component={EditProfileScreen} options={{ presentation: 'modal' }} />
          <Stack.Screen name="FollowList" component={FollowListScreen} options={{ headerShown: true }} />
          <Stack.Screen name="CreateCamera" component={CreateCameraScreen} options={{ presentation: 'fullScreenModal' }} />
          <Stack.Screen name="CreatePreview" component={CreatePreviewScreen} options={{ presentation: 'fullScreenModal' }} />
          <Stack.Screen name="Live" component={LiveScreen} />
          <Stack.Screen name="GoLive" component={GoLiveScreen} options={{ presentation: 'fullScreenModal' }} />
          <Stack.Screen name="WatchLive" component={WatchLiveScreen} options={{ presentation: 'fullScreenModal' }} />
        </Stack.Navigator>
      )}
    </NavigationContainer>
  );
}
