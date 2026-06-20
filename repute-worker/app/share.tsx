import React, { useState } from 'react';
import { View, Text, Pressable, ScrollView, ActivityIndicator } from 'react-native';
import { apiFetch } from '../lib/api';
import { Watermark } from '../components/Watermark';
import { TopBar } from '../components/TopBar';
import { BottomNav } from '../components/BottomNav';

const INSTITUTIONS = [
  { type: 'bank', label: 'BANKS', desc: 'Secure retail reliability checks' },
  { type: 'nbfc', label: 'NBFC LOANS', desc: 'Microfinance loan verification' },
  { type: 'landlord', label: 'LANDLORDS', desc: 'Proof of income rent leases' },
  { type: 'insurer', label: 'INSURERS', desc: 'Premium risk assessment checks' },
] as const;

export default function Share() {
  const [selectedInst, setSelectedInst] = useState<'bank' | 'nbfc' | 'landlord' | 'insurer' | null>(null);
  const [shareToken, setShareToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleShare = async () => {
    if (!selectedInst) return;

    setError('');
    setLoading(true);
    setShareToken(null);

    try {
      const response = await apiFetch('/api/shares', {
        method: 'POST',
        body: { institutionType: selectedInst },
      });

      if (response.success && response.shareToken) {
        setShareToken(response.shareToken);
      } else {
        setError(response.error || 'Failed to generate token.');
      }
    } catch (err: any) {
      setError(err.message || 'Failed to connect to verification nodes.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View className="flex-1 bg-paper justify-between relative">
      <Watermark />
      <TopBar />

      <ScrollView contentContainerStyle={{ flexGrow: 1 }} className="p-6">
        <Text className="text-[10px] text-inkSoft font-mono tracking-wider uppercase block mb-1">
          CONSENT CONTROL PANEL
        </Text>
        <Text className="text-2xl font-mono font-bold text-ink uppercase mb-6">
          SHARE PROFILE
        </Text>

        {error ? (
          <View className="border border-stampRed bg-stampRed/5 p-3 mb-6 rounded-xs">
            <Text className="text-stampRed font-mono text-xs uppercase">
              ERROR: {error}
            </Text>
          </View>
        ) : null}

        {shareToken ? (
          /* Share Token Reveal Card */
          <View className="border-2 border-verifiedGreen bg-verifiedGreen/5 p-8 items-center justify-center rounded-xs mb-8">
            <Text className="text-verifiedGreen font-mono text-[10px] uppercase font-bold tracking-widest mb-4">
              ✓ SHARE TUNNEL OPEN
            </Text>
            <Text className="text-inkSoft font-sans text-xs text-center mb-6 leading-normal">
              Give this cryptographically signed token to the {selectedInst?.toUpperCase()} officer. They will use this token to query your score and verify your HMAC ledger history.
            </Text>
            
            <View className="border-2 border-double border-verifiedGreen px-8 py-6 bg-paperRaised rounded-xs mb-6">
              <Text className="text-verifiedGreen font-mono text-center font-bold text-3xl tracking-widest select-all">
                {shareToken}
              </Text>
            </View>

            <Pressable
              onPress={() => {
                setShareToken(null);
                setSelectedInst(null);
              }}
              className="border border-ink px-6 py-2.5 rounded-xs"
            >
              <Text className="text-ink font-mono font-bold text-xs uppercase tracking-wider">
                CLOSE TUNNEL
              </Text>
            </Pressable>
          </View>
        ) : (
          /* Institution Selection Panel */
          <View className="space-y-6">
            <Text className="text-xs text-inkSoft leading-relaxed font-sans">
              Choose the category of institution you wish to grant temporary verification access to your reputation indicators.
            </Text>

            {/* Grid of institutions */}
            <View className="flex-row flex-wrap gap-4">
              {INSTITUTIONS.map((inst) => {
                const isSelected = selectedInst === inst.type;
                return (
                  <Pressable
                    key={inst.type}
                    onPress={() => setSelectedInst(inst.type)}
                    className={`w-[47%] p-4 border rounded-xs ${
                      isSelected 
                        ? 'bg-paperRaised border-ink border-2' 
                        : 'bg-paperRaised/40 border-paperLine/50'
                    }`}
                  >
                    <View className="flex-row justify-between items-center mb-2">
                      <Text className="text-ink font-mono font-bold text-xs">
                        {inst.label}
                      </Text>
                      {isSelected && (
                        <Text className="text-stampRed font-mono font-bold text-[10px]">
                          [✕]
                        </Text>
                      )}
                    </View>
                    <Text className="text-[10px] text-inkSoft font-sans leading-normal">
                      {inst.desc}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <View className="pt-6 border-t border-paperLine/30">
              {selectedInst ? (
                <Pressable
                  onPress={handleShare}
                  disabled={loading}
                  className="w-full bg-ink py-4 items-center justify-center rounded-xs border-2 border-ink active:bg-inkSoft"
                >
                  {loading ? (
                    <View className="flex-row items-center justify-center">
                      <ActivityIndicator size="small" color="#ECE6D6" />
                      <Text className="text-paper font-mono font-bold text-xs uppercase tracking-widest ml-2">
                        GENERATING CODE...
                      </Text>
                    </View>
                  ) : (
                    <Text className="text-paper font-mono font-bold text-xs uppercase tracking-widest">
                      AUTHORIZE AND GENERATE CODE
                    </Text>
                  )}
                </Pressable>
              ) : (
                <View className="border border-ink/20 py-4 items-center justify-center rounded-xs opacity-50">
                  <Text className="text-ink/40 font-mono font-bold text-xs uppercase tracking-widest">
                    SELECT CATEGORY TO CONTINUE
                  </Text>
                </View>
              )}
            </View>
          </View>
        )}
      </ScrollView>

      <BottomNav activeTab="share" />
    </View>
  );
}
