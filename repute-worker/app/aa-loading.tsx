import React, { useEffect, useState } from 'react';
import { View, Text, ActivityIndicator, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import { apiFetch } from '../lib/api';
import { Watermark } from '../components/Watermark';
import { TopBar } from '../components/TopBar';

const STEPS = [
  'ESTABLISHING FIP HANDSHAKE',
  'DECRYPTING DEPOSIT ENTRIES',
  'BUILDING SHADOW LEDGER',
  'CALCULATING TRUST VERDICTS'
];

export default function AaLoading() {
  const [currentStepIdx, setCurrentStepIdx] = useState(0);
  const [apiDone, setApiDone] = useState(false);
  const [error, setError] = useState('');
  const router = useRouter();

  useEffect(() => {
    let mounted = true;
    const runSimulation = async () => {
      try {
        const response = await apiFetch('/api/aa/simulate', {
          method: 'POST',
        });
        if (response.success) {
          if (mounted) setApiDone(true);
        } else {
          if (mounted) setError(response.error || 'Account Aggregator connection failed.');
        }
      } catch (err: any) {
        if (mounted) setError(err.message || 'Network request failed.');
      }
    };

    runSimulation();

    return () => {
      mounted = false;
    };
  }, []);

  // Progression timer for the UI steps
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentStepIdx((idx) => {
        if (idx < STEPS.length - 1) {
          return idx + 1;
        } else {
          clearInterval(timer);
          return idx;
        }
      });
    }, 1500);

    return () => clearInterval(timer);
  }, []);

  // When both the steps have finished showing and the API is successful, navigate to score
  useEffect(() => {
    if (apiDone && currentStepIdx === STEPS.length - 1) {
      const delay = setTimeout(() => {
        router.replace('/score');
      }, 800);
      return () => clearTimeout(delay);
    }
  }, [apiDone, currentStepIdx]);

  return (
    <View className="flex-1 bg-paper justify-between p-8 relative">
      <Watermark />
      <TopBar />

      <View className="flex-1 justify-center py-12">
        <Text className="text-[10px] text-inkSoft font-mono tracking-widest uppercase block mb-1">
          ACCOUNT AGGREGATOR CONSENT
        </Text>
        <Text className="text-2xl font-mono font-bold text-ink uppercase mb-8">
          RETRIEVING LEDGER DATA
        </Text>

        {error ? (
          <View className="border border-stampRed bg-stampRed/5 p-4 rounded-xs mb-8">
            <Text className="text-stampRed font-mono text-xs uppercase mb-2">
              ERROR: CONNECTION CRASHED
            </Text>
            <Text className="text-stampRed font-sans text-xs leading-normal">
              {error}
            </Text>
            <Pressable
              onPress={() => router.replace('/consent')}
              className="mt-4 bg-stampRed py-2.5 items-center justify-center rounded-xs"
            >
              <Text className="text-paper font-mono font-bold text-xs uppercase">
                RETURN TO CONSENT
              </Text>
            </Pressable>
          </View>
        ) : (
          <View className="space-y-4 border border-paperLine bg-paperRaised/30 p-6 rounded-xs">
            {STEPS.map((step, idx) => {
              let statusText = 'PENDING';
              let statusStyle = 'text-inkSoft';
              if (idx < currentStepIdx) {
                statusText = '✓ DONE';
                statusStyle = 'text-verifiedGreen font-bold';
              } else if (idx === currentStepIdx) {
                statusText = 'RUNNING';
                statusStyle = 'text-ink font-bold animate-pulse';
              }

              return (
                <View key={idx} className="flex-row justify-between items-center py-2 border-b border-paperLine/20">
                  <Text className={`font-mono text-xs ${idx === currentStepIdx ? 'text-ink' : 'text-inkSoft'}`}>
                    {step}
                  </Text>
                  <Text className={`font-mono text-[10px] uppercase tracking-wider ${statusStyle}`}>
                    {statusText}
                  </Text>
                </View>
              );
            })}
          </View>
        )}

        {!error && (
          <View className="mt-8 flex-row items-center justify-center space-x-3">
            <ActivityIndicator size="small" color="#1B2A4A" />
            <Text className="text-[10px] text-inkSoft font-mono uppercase tracking-wider ml-2">
              COMPUTING SHADOW LEDGER...
            </Text>
          </View>
        )}
      </View>

      <View className="w-full space-y-4 pb-4">
        <View className="border border-stampRed/30 bg-stampRed/5 p-3 rounded-xs">
          <Text className="text-[9px] text-stampRed font-mono text-center uppercase">
            Account Aggregator sandbox - simulated for demo purposes.
          </Text>
        </View>
        <Text className="text-[9px] text-inkSoft font-mono uppercase text-center">
          SECURE ENCLAVE ACTIVE
        </Text>
      </View>
    </View>
  );
}
