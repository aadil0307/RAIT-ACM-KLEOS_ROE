import React, { useState } from 'react';
import { View, Text, TextInput, Pressable, ScrollView, KeyboardAvoidingView, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '../lib/auth-context';
import { Watermark } from '../components/Watermark';

const AVAILABLE_PLATFORMS = ['SWIGGY', 'ZOMATO', 'UBER', 'RAPIDO', 'BLINKIT', 'OLA'];

export default function ProfileSetup() {
  const [name, setName] = useState('E2E Tester');
  const [selectedPlatforms, setSelectedPlatforms] = useState<string[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { updateProfile } = useAuth();
  const router = useRouter();

  const togglePlatform = (p: string) => {
    if (selectedPlatforms.includes(p)) {
      setSelectedPlatforms(selectedPlatforms.filter((item) => item !== p));
    } else {
      setSelectedPlatforms([...selectedPlatforms, p]);
    }
  };

  const handleSave = async () => {
    setError('');
    if (!name.trim()) {
      setError('Name is required.');
      return;
    }

    setLoading(true);
    try {
      await updateProfile(name.trim(), selectedPlatforms);
      // Success, route to consent screen
      router.replace('/consent');
    } catch (err: any) {
      setError(err.message || 'Failed to initialize profile.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View className="flex-1 bg-paper justify-between p-8 relative">
      <Watermark />

          <View className="mt-8">
            <Text className="text-[10px] text-inkSoft font-mono tracking-widest uppercase block mb-1">
              STEP 03 // ATTRIBUTE SETUP
            </Text>
            <Text className="text-3xl font-mono font-bold text-ink uppercase mb-2">
              SETUP PROFILE
            </Text>
            <Text className="text-sm text-inkSoft leading-relaxed mb-8">
              Establish your verified legal name and select the platforms you actively work on.
            </Text>

            {error ? (
              <View className="border border-stampRed bg-stampRed/5 p-3 mb-6 rounded-xs">
                <Text className="text-stampRed font-mono text-xs uppercase">
                  ERROR: {error}
                </Text>
              </View>
            ) : null}

            {/* Legal name */}
            <View className="space-y-2 mb-6">
              <Text className="text-[10px] text-ink font-mono uppercase tracking-wider">
                FULL LEGAL NAME (AS PER BANK RECORD)
              </Text>
              <TextInput
                value={name}
                onChangeText={(txt) => {
                  setError('');
                  setName(txt);
                }}
                className="border-b-2 border-ink py-2 text-ink font-mono text-md"
                placeholder="JOHN DOE"
                placeholderTextColor="#A23B2E40"
              />
            </View>

            {/* Platform chips */}
            <View className="mt-6">
              <Text className="text-[10px] text-ink font-mono uppercase tracking-wider mb-4">
                ACTIVE WORK PLATFORMS
              </Text>
              
              <View className="flex-row flex-wrap gap-2">
                {AVAILABLE_PLATFORMS.map((p) => {
                  const isSelected = selectedPlatforms.includes(p);
                  return (
                    <Pressable
                      key={p}
                      onPress={() => togglePlatform(p)}
                      className={`px-4 py-2 border rounded-xs ${
                        isSelected 
                          ? 'bg-ink border-ink' 
                          : 'bg-transparent border-ink/30'
                      }`}
                    >
                      <Text className={`font-mono text-[11px] font-bold ${
                        isSelected ? 'text-paper' : 'text-ink'
                      }`}>
                        {p} {isSelected ? '✕' : ''}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          </View>

          <View className="w-full mt-8">
            <Pressable
              onPress={handleSave}
              disabled={loading || !name.trim()}
              className={`w-full py-4 items-center justify-center rounded-xs border-2 border-ink ${
                !name.trim() || loading ? 'bg-transparent border-ink/30 opacity-50' : 'bg-ink active:bg-inkSoft'
              }`}
            >
              <Text className={`font-mono font-bold text-xs uppercase tracking-widest ${
                !name.trim() ? 'text-ink/40' : 'text-paper'
              }`}>
                {loading ? 'WRITING RECORD...' : 'CONTINUE TO CONSENT'}
              </Text>
            </Pressable>
          </View>
    </View>
  );
}
