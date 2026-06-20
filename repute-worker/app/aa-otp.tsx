import React, { useState } from 'react';
import { View, Text, TextInput, Pressable, ActivityIndicator } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Watermark } from '../components/Watermark';

export default function AaOtp() {
  const { bank } = useLocalSearchParams<{ bank: string }>();
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleVerify = () => {
    setError('');
    if (code !== '123456') {
      setError('Invalid security code. Please use the simulated OTP: 123456');
      return;
    }

    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      router.push({
        pathname: '/aa-loading',
        params: { bank },
      });
    }, 2000);
  };

  return (
    <View className="flex-1 bg-paper justify-between p-8 relative">
      <Watermark />

      <View className="mt-8">
        <Pressable onPress={() => router.back()} className="mb-8">
          <Text className="text-ink font-mono text-xs uppercase tracking-wider">&lt; BACK</Text>
        </Pressable>

        <Text className="text-[10px] text-inkSoft font-mono tracking-widest uppercase block mb-1">
          ACCOUNT AGGREGATOR CONSENT
        </Text>
        <Text className="text-3xl font-mono font-bold text-ink uppercase mb-2">
          BANK OTP VERIFY
        </Text>
        <Text className="text-sm text-inkSoft leading-relaxed mb-6">
          Enter the 6-digit consent authorization code sent by {bank || 'your bank'} to authorize the connection.
        </Text>

        <View className="border border-warnAmber bg-warnAmber/5 p-3 mb-6 rounded-xs">
          <Text className="text-warnAmber font-mono text-xs uppercase font-bold">
            SIMULATION OTP: 123456
          </Text>
        </View>

        {error ? (
          <View className="border border-stampRed bg-stampRed/5 p-3 mb-6 rounded-xs">
            <Text className="text-stampRed font-mono text-xs uppercase">
              ERROR: {error}
            </Text>
          </View>
        ) : null}

        {loading ? (
          <View className="border border-paperLine bg-paperRaised p-6 rounded-xs items-center justify-center space-y-3">
            <ActivityIndicator size="small" color="#1B2A4A" />
            <Text className="text-ink font-mono text-xs uppercase font-bold tracking-wide mt-2">
              VERIFYING CONSENT SECURITY KEY...
            </Text>
          </View>
        ) : (
          <View className="space-y-4">
            <Text className="text-[10px] text-ink font-mono uppercase tracking-wider">
              6-DIGIT CONSENT CODE
            </Text>
            <View className="border-b-2 border-ink py-2">
              <TextInput
                value={code}
                onChangeText={(txt) => {
                  setError('');
                  setCode(txt.replace(/[^0-9]/g, '').slice(0, 6));
                }}
                keyboardType="number-pad"
                className="text-ink font-mono text-2xl tracking-[12px] text-center"
                placeholder="000000"
                placeholderTextColor="#A23B2E40"
                autoFocus
                secureTextEntry={false}
              />
            </View>
          </View>
        )}
      </View>

      <View className="w-full mt-8 space-y-4">
        <View className="border border-stampRed/30 bg-stampRed/5 p-3 rounded-xs">
          <Text className="text-[9px] text-stampRed font-mono text-center uppercase">
            Account Aggregator sandbox - simulated for demo purposes.
          </Text>
        </View>

        <Pressable
          onPress={handleVerify}
          disabled={loading || code.length < 6}
          className={`w-full py-4 items-center justify-center rounded-xs border-2 border-ink ${
            code.length < 6 || loading ? 'bg-transparent border-ink/30 opacity-50' : 'bg-ink active:bg-inkSoft'
          }`}
        >
          <Text className={`font-mono font-bold text-xs uppercase tracking-widest ${
            code.length < 6 ? 'text-ink/40' : 'text-paper'
          }`}>
            VERIFY CONSENT
          </Text>
        </Pressable>
      </View>
    </View>
  );
}
