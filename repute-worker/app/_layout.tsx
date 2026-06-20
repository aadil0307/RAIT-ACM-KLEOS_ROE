import "../global.css";
import React, { useEffect } from 'react';
import { Slot, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { AuthProvider, useAuth } from '../lib/auth-context';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { View } from 'react-native';

function AppContent() {
  const { isAuthenticated, isLoading, user } = useAuth();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (isLoading) return;

    const currentScreen = segments[0] || '';
    const inAuthGroup = ['consent', 'upload', 'processing', 'ledger', 'score', 'share', 'profile-setup', 'aa-fip', 'aa-consent', 'aa-otp', 'aa-loading'].includes(currentScreen);

    if (!isAuthenticated && inAuthGroup) {
      router.replace('/');
    } else if (isAuthenticated && !inAuthGroup) {
      if (!user?.name) {
        router.replace('/profile-setup');
      } else {
        router.replace('/consent');
      }
    }
  }, [isAuthenticated, isLoading, user, segments]);

  return (
    <SafeAreaView className="flex-1 bg-paper" edges={['top', 'left', 'right']}>
      <StatusBar style="dark" />
      <View className="flex-1 bg-paper">
        <Slot />
      </View>
    </SafeAreaView>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </SafeAreaProvider>
  );
}

export const unstable_settings = {
  initialRouteName: 'index',
};
