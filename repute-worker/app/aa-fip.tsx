import React from 'react';
import { View, Text, Pressable, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { Watermark } from '../components/Watermark';
import { TopBar } from '../components/TopBar';

const BANKS = [
  { id: 'hdfc', name: 'HDFC BANK', code: 'HDFC' },
  { id: 'sbi', name: 'STATE BANK OF INDIA', code: 'SBI' },
  { id: 'icici', name: 'ICICI BANK', code: 'ICICI' },
  { id: 'axis', name: 'AXIS BANK', code: 'AXIS' },
  { id: 'kotak', name: 'KOTAK MAHINDRA BANK', code: 'KOTAK' },
];

export default function AaFip() {
  const router = useRouter();

  const handleSelectBank = (bankName: string) => {
    router.push({
      pathname: '/aa-consent',
      params: { bank: bankName },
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
          SELECT FIP (BANK)
        </Text>
        <Text className="text-xs text-inkSoft leading-relaxed mb-6">
          Choose the bank account that receives your platform gig payouts to establish a connection.
        </Text>

        <View className="border border-stampRed/30 bg-stampRed/5 p-4 rounded-xs mb-8">
          <Text className="text-stampRed font-mono font-bold text-xs uppercase mb-1">
            DEMO DISCLAIMER:
          </Text>
          <Text className="text-[10px] text-stampRed font-mono leading-normal">
            Account Aggregator sandbox - simulated for demo purposes.
          </Text>
        </View>

        <View className="space-y-4">
          {BANKS.map((bank) => (
            <Pressable
              key={bank.id}
              onPress={() => handleSelectBank(bank.name)}
              className="border border-paperLine bg-paperRaised/60 p-5 rounded-xs active:bg-paperLine/20 flex-row justify-between items-center"
            >
              <View>
                <Text className="text-ink font-mono font-bold text-sm tracking-wide">
                  {bank.name}
                </Text>
                <Text className="text-[9px] text-inkSoft font-mono mt-1">
                  CODE: {bank.code} // REBIT-SPEC
                </Text>
              </View>
              <Text className="text-ink font-mono text-xs font-bold">&gt;</Text>
            </Pressable>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}
