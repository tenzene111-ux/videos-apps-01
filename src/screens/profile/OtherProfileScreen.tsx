import React from 'react';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../../navigation/types';
import ProfileScreen from './ProfileScreen';

type Props = NativeStackScreenProps<RootStackParamList, 'OtherProfile'>;

export default function OtherProfileScreen({ route, navigation }: Props) {
  return <ProfileScreen navigation={navigation} userId={route.params.userId} />;
}
