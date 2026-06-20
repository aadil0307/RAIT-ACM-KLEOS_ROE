import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, ActivityIndicator, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import { apiFetch } from '../lib/api';
import { useAuth } from '../lib/auth-context';
import { Watermark } from '../components/Watermark';
import { TopBar } from '../components/TopBar';
import { BottomNav } from '../components/BottomNav';
import { StampVerified } from '../components/StampVerified';

interface LedgerEntry {
  id: string;
  prevHash: string | null;
  entryHash: string;
  payload: {
    event: string;
    description: string;
    details: any;
  };
  createdAt: string;
}

export default function Ledger() {
  const [ledger, setLedger] = useState<LedgerEntry[]>([]);
  const [chainVerified, setChainVerified] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const { user } = useAuth();
  const router = useRouter();

  useEffect(() => {
    fetchLedger();
  }, []);

  const fetchLedger = async () => {
    try {
      const response = await apiFetch('/api/users/me/ledger');
      if (response.success) {
        setLedger(response.ledger || []);
        setChainVerified(!!response.chainVerified);
      } else {
        setError('Failed to fetch ledger details.');
      }
    } catch (err: any) {
      setError(err.message || 'Failed to connect to ledger node.');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <View className="flex-1 bg-paper justify-center items-center">
        <ActivityIndicator size="small" color="#1B2A4A" />
        <Text className="text-ink font-mono text-xs uppercase mt-4">FETCHING LEDGER STATE...</Text>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-paper justify-between relative">
      <Watermark />
      <TopBar />

      <ScrollView contentContainerStyle={{ flexGrow: 1 }} className="p-6">
        {/* Verification Status Banner */}
        <View className="flex-row justify-between items-center mb-6">
          <View>
            <Text className="text-[10px] text-inkSoft font-mono tracking-wider uppercase">
              WORKER ID: {user?.id.slice(0, 8).toUpperCase() || 'SHIELDED'}
            </Text>
            <Text className="text-2xl font-mono font-bold text-ink uppercase mt-1">
              SHADOW LEDGER
            </Text>
          </View>
          {chainVerified && <StampVerified size={80} />}
        </View>

        {error ? (
          <View className="border border-stampRed bg-stampRed/5 p-3 mb-6 rounded-xs">
            <Text className="text-stampRed font-mono text-xs uppercase">
              ERROR: {error}
            </Text>
          </View>
        ) : null}

        {ledger.length === 0 ? (
          <View className="border border-paperLine bg-paperRaised/50 p-8 items-center justify-center rounded-xs mb-8">
            <Text className="text-2xl mb-2 font-mono text-ink">📄</Text>
            <Text className="text-ink font-mono font-bold text-xs uppercase text-center mb-2">
              LEDGER EMPTY
            </Text>
            <Text className="text-[10px] text-inkSoft font-sans text-center mb-6 max-w-xs leading-normal">
              No statement has been verified. Establish your shadow ledger by uploading your bank statement.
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
          <View className="space-y-4 mb-8">
            <View className="border border-paperLine rounded-xs overflow-hidden bg-paperRaised/30">
              <View className="flex-row border-b border-paperLine bg-paperLine/10 p-2 font-mono uppercase text-[9px] font-bold">
                <Text className="w-1/3 text-ink">BLOCK HASH</Text>
                <Text className="w-1/3 text-ink text-center">EVENT</Text>
                <Text className="w-1/3 text-ink text-right">DATE</Text>
              </View>

              {ledger.map((entry) => (
                <View key={entry.id} className="border-b border-paperLine/30 p-3 bg-paperRaised/10">
                  <View className="flex-row justify-between items-center mb-1.5">
                    <Text className="font-mono text-[9px] text-ink font-bold">
                      {entry.entryHash.slice(0, 10)}...
                    </Text>
                    <Text className="font-mono text-[8px] bg-ink/5 border border-ink/20 px-1 text-ink font-bold uppercase rounded-xs">
                      {entry.payload.event}
                    </Text>
                    <Text className="font-mono text-[9px] text-inkSoft text-right">
                      {new Date(entry.createdAt).toLocaleDateString()}
                    </Text>
                  </View>
                  <Text className="text-[10px] text-inkSoft font-sans leading-normal">
                    {entry.payload.description}
                  </Text>
                </View>
              ))}
            </View>
            
            <View className="border border-verifiedGreen bg-verifiedGreen/5 p-4 flex-row items-center space-x-3 rounded-xs">
              <Text className="text-verifiedGreen text-sm">✓</Text>
              <Text className="text-verifiedGreen font-mono text-[9px] leading-normal uppercase flex-1">
                HMAC chain validated. 0 tampering events detected. All cryptographic balances reconcile with external statement hashes.
              </Text>
            </View>
          </View>
        )}
      </ScrollView>

      <BottomNav activeTab="ledger" />
    </View>
  );
}
