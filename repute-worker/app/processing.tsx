import React, { useEffect, useState } from 'react';
import { View, Text, ActivityIndicator, Pressable } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { apiFetch } from '../lib/api';
import { Watermark } from '../components/Watermark';
import { TopBar } from '../components/TopBar';

const STEPS = [
  'READING TRANSACTION RECORDS...',
  'EXTRACTING PLATFORM IDENTIFIERS...',
  'MATCHING GIG WORK VERDICTS...',
  'BUILDING REPUTATION ENTRIES...',
  'SECURING SHADOW LEDGER HASHES...',
  'CALCULATING TRUST VERDICTS...'
];

export default function Processing() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [currentStepIdx, setCurrentStepIdx] = useState(0);
  const [status, setStatus] = useState<'processing' | 'ready' | 'failed' | 'needs_review'>('processing');
  const [error, setError] = useState('');
  const router = useRouter();

  // Fake step progression in UI for nicer animations/loading visual
  useEffect(() => {
    const stepTimer = setInterval(() => {
      setCurrentStepIdx((idx) => (idx < STEPS.length - 1 ? idx + 1 : idx));
    }, 2500);

    return () => clearInterval(stepTimer);
  }, []);

  // Poll status endpoint every 2 seconds
  useEffect(() => {
    if (!id) return;

    const pollTimer = setInterval(async () => {
      try {
        const data = await apiFetch(`/api/statements/${id}/status`);
        if (data.success) {
          const parseStatus = data.parse_status;
          
          if (parseStatus === 'ready' || parseStatus === 'needs_review') {
            clearInterval(pollTimer);
            setStatus(parseStatus);
            
            // Wait 1 second for a smooth transition in the UI
            setTimeout(() => {
              router.replace('/ledger');
            }, 1000);
          } else if (parseStatus === 'failed') {
            clearInterval(pollTimer);
            setStatus('failed');
            setError('Statement parsing failed. Please ensure the PDF contains text-based transactions.');
          }
        }
      } catch (err: any) {
        console.error('Polling error:', err);
        // Don't clear interval, retry on network hiccup
      }
    }, 2000);

    return () => clearInterval(pollTimer);
  }, [id]);

  if (status === 'failed') {
    return (
      <View className="flex-1 bg-paper justify-between p-8 relative">
        <Watermark />
        <View className="mt-12">
          <Text className="text-stampRed font-mono text-[10px] tracking-widest uppercase mb-1">
            CRITICAL EXTRAC VERIFICATION FAILURE
          </Text>
          <Text className="text-2xl font-mono font-bold text-ink uppercase mb-6">
            INGESTION CRASHED
          </Text>
          <View className="border border-stampRed bg-stampRed/5 p-4 rounded-xs mb-8">
            <Text className="text-stampRed font-sans text-xs leading-normal">
              {error || 'Unable to parse the bank statement PDF.'}
            </Text>
          </View>
        </View>

        <Pressable
          onPress={() => router.replace('/upload')}
          className="w-full bg-ink py-4 items-center justify-center rounded-xs border-2 border-ink active:bg-inkSoft"
        >
          <Text className="text-paper font-mono font-bold text-xs uppercase tracking-widest">
            TRY NEW STATEMENT
          </Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-paper justify-between p-8 relative">
      <Watermark />
      <TopBar />

      <View className="items-center justify-center flex-1 py-12">
        <ActivityIndicator size="large" color="#A23B2E" />
        
        <View className="mt-8 items-center space-y-2">
          <Text className="text-ink font-mono font-bold text-sm tracking-wider animate-pulse text-center">
            {STEPS[currentStepIdx]}
          </Text>
          <Text className="text-[10px] text-inkSoft font-mono uppercase tracking-widest">
            NODE RUNNING VERIFICATION PROOFS
          </Text>
        </View>

        <View className="mt-12 border border-paperLine bg-paperRaised/50 p-4 rounded-xs max-w-xs">
          <Text className="text-[9px] text-inkSoft leading-normal text-center font-sans">
            Please remain on this screen. We are compiling transaction indicators and matching economic signals in real-time.
          </Text>
        </View>
      </View>

      <View className="items-center pb-4">
        <Text className="text-[9px] text-inkSoft font-mono uppercase">
          SECURE ENCLAVE ACTIVE
        </Text>
      </View>
    </View>
  );
}
