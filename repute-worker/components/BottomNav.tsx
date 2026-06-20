import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { useRouter } from 'expo-router';

export function BottomNav({ activeTab }: { activeTab: 'ledger' | 'score' | 'share' }) {
  const router = useRouter();

  return (
    <View className="flex-row bg-paperRaised border-t border-paperLine py-3 px-6 justify-between items-center">
      {/* Ledger Button */}
      <Pressable 
        onPress={() => router.replace('/ledger')}
        className="flex-1 items-center py-1"
      >
        <Text className={`font-mono text-xs uppercase font-bold tracking-wider ${
          activeTab === 'ledger' ? 'text-stampRed' : 'text-inkSoft'
        }`}>
          [ {activeTab === 'ledger' ? '● LEDGER' : 'LEDGER'} ]
        </Text>
      </Pressable>

      {/* Score Button */}
      <Pressable 
        onPress={() => router.replace('/score')}
        className="flex-1 items-center py-1"
      >
        <Text className={`font-mono text-xs uppercase font-bold tracking-wider ${
          activeTab === 'score' ? 'text-stampRed' : 'text-inkSoft'
        }`}>
          [ {activeTab === 'score' ? '● SCORE' : 'SCORE'} ]
        </Text>
      </Pressable>

      {/* Share Button */}
      <Pressable 
        onPress={() => router.replace('/share')}
        className="flex-1 items-center py-1"
      >
        <Text className={`font-mono text-xs uppercase font-bold tracking-wider ${
          activeTab === 'share' ? 'text-stampRed' : 'text-inkSoft'
        }`}>
          [ {activeTab === 'share' ? '● SHARE' : 'SHARE'} ]
        </Text>
      </Pressable>
    </View>
  );
}
