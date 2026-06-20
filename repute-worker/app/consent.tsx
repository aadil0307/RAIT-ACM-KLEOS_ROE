import React, { useState } from 'react';
import { View, Text, Pressable, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '../lib/auth-context';
import { Watermark } from '../components/Watermark';
import { TopBar } from '../components/TopBar';

export default function Consent() {
  const [toggleSms, setToggleSms] = useState(false);
  const [toggleLoc, setToggleLoc] = useState(false);
  const router = useRouter();

  const handleProceed = () => {
    // Navigate to statement upload
    router.push('/upload');
  };

  return (
    <View className="flex-1 bg-paper">
      <TopBar />
      <ScrollView contentContainerStyle={{ flexGrow: 1 }} className="p-8 relative">
        <Watermark />

        <Text className="text-[10px] text-inkSoft font-mono tracking-widest uppercase block mb-1">
          STEP 04 // DATA AUTHORIZATION
        </Text>
        <Text className="text-3xl font-mono font-bold text-ink uppercase mb-6">
          PROOF CONSENT
        </Text>

        <View className="border border-paperLine p-6 bg-paperRaised rounded-xs mb-8 space-y-4">
          <Text className="text-ink font-mono font-bold text-xs uppercase tracking-wide">
            VERIFIABLE DATA DEPOSIT
          </Text>
          <Text className="text-xs text-inkSoft leading-relaxed">
            Repute verifies your gig platform earnings by analyzing your uploaded bank statements.
          </Text>
          <Text className="text-xs text-inkSoft leading-relaxed font-bold">
            We extract income transactions related to platforms only. No account credentials are requested or saved.
          </Text>
        </View>

        {/* Toggles */}
        <View className="space-y-6 mb-10">
          {/* SMS Toggle */}
          <Pressable 
            onPress={() => setToggleSms(!toggleSms)}
            className="flex-row items-start space-x-4"
          >
            <View className="w-5 h-5 border-2 border-ink justify-center items-center rounded-xs mt-0.5 mr-3 bg-paperRaised">
              <Text className="font-mono text-xs text-stampRed font-bold">
                {toggleSms ? '✕' : ''}
              </Text>
            </View>
            <View className="flex-1">
              <Text className="text-ink font-mono font-bold text-xs uppercase">
                ALLOW SMS NOTIFICATION BACKUP
              </Text>
              <Text className="text-[10px] text-inkSoft font-sans mt-1 leading-normal">
                Verifies real-time transaction updates using matching SMS bank alerts (optional).
              </Text>
            </View>
          </Pressable>

          {/* Location Toggle */}
          <Pressable 
            onPress={() => setToggleLoc(!toggleLoc)}
            className="flex-row items-start space-x-4"
          >
            <View className="w-5 h-5 border-2 border-ink justify-center items-center rounded-xs mt-0.5 mr-3 bg-paperRaised">
              <Text className="font-mono text-xs text-stampRed font-bold">
                {toggleLoc ? '✕' : ''}
              </Text>
            </View>
            <View className="flex-1">
              <Text className="text-ink font-mono font-bold text-xs uppercase">
                ALLOW LOCATION PATTERN MATCH
              </Text>
              <Text className="text-[10px] text-inkSoft font-sans mt-1 leading-normal">
                Cross-references app coordinates with delivery routing to verify gig shift activity (optional).
              </Text>
            </View>
          </Pressable>
        </View>

        <View className="space-y-3 mt-auto">
          <Pressable
            onPress={() => router.push('/upload')}
            className="w-full bg-ink py-4 items-center justify-center rounded-xs border-2 border-ink active:bg-inkSoft"
          >
            <Text className="text-paper font-mono font-bold text-xs uppercase tracking-widest">
              UPLOAD STATEMENT (PDF)
            </Text>
          </Pressable>

          <Pressable
            onPress={() => router.push('/aa-fip')}
            className="w-full bg-transparent py-4 items-center justify-center rounded-xs border-2 border-ink active:bg-ink/5"
          >
            <Text className="text-ink font-mono font-bold text-xs uppercase tracking-widest">
              CONNECT VIA BANK (AA)
            </Text>
          </Pressable>
        </View>
      </ScrollView>
    </View>
  );
}
