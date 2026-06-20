import React, { useEffect } from 'react';
import { View, Text, Pressable, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '../lib/auth-context';
import { Watermark } from '../components/Watermark';

export default function Splash() {
  const { isAuthenticated, isLoading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!isLoading && isAuthenticated) {
      router.replace('/consent');
    }
  }, [isAuthenticated, isLoading]);

  if (isLoading) {
    return (
      <View className="flex-1 bg-paper justify-center items-center font-mono">
        <ActivityIndicator size="small" color="#1B2A4A" />
        <Text className="text-ink font-mono text-xs uppercase mt-4">BOOTING NODE...</Text>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-paper justify-between items-center p-8 relative">
      <Watermark />

      {/* Decorative spacing */}
      <View />

      {/* Brand Section */}
      <View className="items-center">
        <View className="border-2 border-ink px-6 py-4 rounded-xs mb-4">
          <Text className="text-ink font-mono font-bold text-3xl tracking-widest uppercase">
            [ REPUTE ]
          </Text>
        </View>
        <Text className="text-ink font-mono text-xs uppercase tracking-wider">
          SHADOW LEDGER SYSTEM
        </Text>
        <Text className="text-inkSoft font-sans text-sm mt-3 text-center px-4 leading-relaxed">
          Your gig work history. Verified, provable, and fully controlled by you.
        </Text>
      </View>

      {/* Actions */}
      <View className="w-full space-y-4">
        <Pressable
          onPress={() => router.push('/signup')}
          className="w-full bg-ink py-4 items-center justify-center rounded-xs border-2 border-ink active:bg-inkSoft"
        >
          <Text className="text-paper font-mono font-bold text-xs uppercase tracking-widest">
            ESTABLISH INDENTIFIER
          </Text>
        </Pressable>

        <Pressable
          onPress={() => router.push('/signup')}
          className="w-full bg-transparent py-4 items-center justify-center rounded-xs border-2 border-ink/40 active:bg-ink/5"
        >
          <Text className="text-ink font-mono font-bold text-xs uppercase tracking-widest">
            RE-VERIFY NODE
          </Text>
        </Pressable>

        <View className="pt-4 items-center">
          <Text className="text-[9px] text-inkSoft font-mono uppercase tracking-wider">
            VERSION 1.0.0 // PROTOCOL V3
          </Text>
        </View>
      </View>
    </View>
  );
}
