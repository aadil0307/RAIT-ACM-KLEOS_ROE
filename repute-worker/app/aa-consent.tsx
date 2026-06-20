import React from 'react';
import { View, Text, Pressable, ScrollView } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Watermark } from '../components/Watermark';
import { TopBar } from '../components/TopBar';

export default function AaConsent() {
  const router = useRouter();
  const { bank } = useLocalSearchParams<{ bank: string }>();

  const handleApprove = () => {
    router.push({
      pathname: '/aa-otp',
      params: { bank },
    });
  };

  return (
    <View className="flex-1 bg-paper">
      <TopBar />
      <ScrollView contentContainerStyle={{ flexGrow: 1 }} className="p-8 relative">
        <Watermark />

        <Pressable onPress={() => router.back()} className="mb-6">
          <Text className="text-ink font-mono text-xs uppercase tracking-wider">&lt; BACK</Text>
        </Pressable>

        <Text className="text-[10px] text-inkSoft font-mono tracking-widest uppercase block mb-1">
          ACCOUNT AGGREGATOR CONSENT
        </Text>
        <Text className="text-2xl font-mono font-bold text-ink uppercase mb-2">
          CONSENT REQUEST
        </Text>
        <Text className="text-xs text-inkSoft leading-relaxed mb-6">
          Review the requested permissions below before approving the connection.
        </Text>

        <View className="border border-paperLine p-6 bg-paperRaised/60 rounded-xs mb-6 space-y-4">
          <Text className="text-ink font-mono font-bold text-xs uppercase tracking-wide">
            CONSENT MANAGER
          </Text>
          <Text className="text-xs text-inkSoft leading-relaxed mb-4">
            Redirecting to your bank's secure consent manager ({bank || 'your bank'}).
          </Text>
          
          <Text className="text-ink font-mono font-bold text-xs uppercase tracking-wide">
            DATA TO BE SHARED
          </Text>
          <Text className="text-xs text-inkSoft leading-relaxed">
            • Read-only access to deposit transaction history.
          </Text>
          <Text className="text-xs text-inkSoft leading-relaxed">
            • Classification of platform gig payouts.
          </Text>
          <Text className="text-xs text-inkSoft leading-relaxed font-bold mt-2">
            No bank login credentials or transfer permissions are requested or saved.
          </Text>
        </View>

        <View className="border border-stampRed/30 bg-stampRed/5 p-4 rounded-xs mb-8">
          <Text className="text-stampRed font-mono font-bold text-xs uppercase mb-1">
            DEMO DISCLAIMER:
          </Text>
          <Text className="text-[10px] text-stampRed font-mono leading-normal">
            Account Aggregator sandbox - simulated for demo purposes.
          </Text>
        </View>

        <View className="mt-auto space-y-3">
          <Pressable
            onPress={handleApprove}
            className="w-full bg-ink py-4 items-center justify-center rounded-xs border-2 border-ink active:bg-inkSoft"
          >
            <Text className="text-paper font-mono font-bold text-xs uppercase tracking-widest">
              APPROVE
            </Text>
          </Pressable>

          <Pressable
            onPress={() => router.replace('/consent')}
            className="w-full bg-transparent py-4 items-center justify-center rounded-xs border-2 border-transparent active:bg-ink/5"
          >
            <Text className="text-inkSoft font-mono text-xs uppercase tracking-widest text-center">
              CANCEL
            </Text>
          </Pressable>
        </View>
      </ScrollView>
    </View>
  );
}
