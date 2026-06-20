import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, ActivityIndicator, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import { apiFetch } from '../lib/api';
import { Watermark } from '../components/Watermark';
import { TopBar } from '../components/TopBar';
import { BottomNav } from '../components/BottomNav';
import { MotiView } from 'moti';

interface ScoreFactor {
  impact: 'positive' | 'negative' | 'neutral';
  points: number;
  label: string;
  details: string;
}

export default function Score() {
  const [score, setScore] = useState<number | null>(null);
  const [factors, setFactors] = useState<ScoreFactor[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const router = useRouter();

  useEffect(() => {
    fetchScore();
  }, []);

  const fetchScore = async () => {
    try {
      const response = await apiFetch('/api/users/me/score');
      if (response.success) {
        setScore(response.score || 0);
        setFactors(response.factors || []);
      } else {
        setError('Failed to fetch trust score.');
      }
    } catch (err: any) {
      setError(err.message || 'Failed to retrieve score.');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <View className="flex-1 bg-paper justify-center items-center">
        <ActivityIndicator size="small" color="#1B2A4A" />
        <Text className="text-ink font-mono text-xs uppercase mt-4">CALCULATING SCORE BALANCE...</Text>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-paper justify-between relative">
      <Watermark />
      <TopBar />

      <ScrollView contentContainerStyle={{ flexGrow: 1 }} className="p-6">
        <Text className="text-[10px] text-inkSoft font-mono tracking-wider uppercase block mb-1">
          COMPUTED VERDICT PROFILE
        </Text>
        <Text className="text-2xl font-mono font-bold text-ink uppercase mb-6">
          RELIABILITY SCORE
        </Text>

        {error ? (
          <View className="border border-stampRed bg-stampRed/5 p-3 mb-6 rounded-xs">
            <Text className="text-stampRed font-mono text-xs uppercase">
              ERROR: {error}
            </Text>
          </View>
        ) : null}

        {score === 0 && factors.length === 0 ? (
          <View className="border border-paperLine bg-paperRaised/50 p-8 items-center justify-center rounded-xs mb-8">
            <Text className="text-3xl mb-2 font-mono text-ink">📊</Text>
            <Text className="text-ink font-mono font-bold text-xs uppercase text-center mb-2">
              SCORE UNCALCULATED
            </Text>
            <Text className="text-[10px] text-inkSoft font-sans text-center mb-6 max-w-xs leading-normal">
              No verification statement found to compute rating. Upload bank statement transactions first.
            </Text>
            <Pressable
              onPress={() => router.push('/upload')}
              className="bg-ink px-6 py-3 border border-ink rounded-xs"
            >
              <Text className="text-paper font-mono font-bold text-xs uppercase tracking-wider">
                DEPOSIT BANK STATEMENT
              </Text>
            </Pressable>
          </View>
        ) : (
          <View className="space-y-6">
            {/* Score circle / stamp graphic */}
            <View className="items-center py-6 bg-paperRaised border border-paperLine rounded-xs">
              <Text className="text-[10px] text-inkSoft font-mono uppercase tracking-wider">
                CALCULATED TRUST WEIGHT
              </Text>
              
              <MotiView
                from={{ scale: 0.3, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: 'spring', duration: 1500 }}
                className="my-4 items-center justify-center w-36 h-36 border-4 border-stampRed border-double rounded-full"
              >
                <Text className="text-stampRed font-mono font-bold text-5xl">
                  {score}
                </Text>
                <Text className="text-stampRed font-mono text-[9px] uppercase tracking-widest mt-1">
                  RELIABLE
                </Text>
              </MotiView>

              <Text className="text-ink font-mono text-xs font-bold uppercase tracking-wider px-6 text-center leading-relaxed">
                {score && score >= 75 ? 'HIGH STABILITY RELIABILITY NODE' :
                 score && score >= 50 ? 'MEDIUM STABILITY RELIABILITY NODE' :
                 'LOW STABILITY / HIGHER PENALTY LEVEL'}
              </Text>
            </View>

            {/* Factors list */}
            <View className="border border-paperLine rounded-xs bg-paperRaised/30 overflow-hidden">
              <View className="bg-paperLine/10 p-3 border-b border-paperLine">
                <Text className="text-ink font-mono font-bold text-xs uppercase tracking-wide">
                  COMPUTATION LEDGER BREAKDOWN
                </Text>
              </View>

              <View className="divide-y divide-paperLine/30">
                {factors.map((factor, idx) => (
                  <View key={idx} className="p-4 flex-row justify-between items-start">
                    <View className="flex-1 mr-4">
                      <Text className="text-ink font-mono font-bold text-xs">
                        {factor.label}
                      </Text>
                      <Text className="text-[10px] text-inkSoft font-sans mt-0.5 leading-normal">
                        {factor.details}
                      </Text>
                    </View>
                    <Text className={`font-mono font-bold text-xs ${
                      factor.impact === 'positive' ? 'text-verifiedGreen' :
                      factor.impact === 'negative' ? 'text-stampRed' :
                      'text-inkSoft'
                    }`}>
                      {factor.points > 0 ? `+${factor.points}` : factor.points}
                    </Text>
                  </View>
                ))}
              </View>
            </View>
          </View>
        )}
      </ScrollView>

      <BottomNav activeTab="score" />
    </View>
  );
}
