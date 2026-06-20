import React, { useState } from 'react';
import { View, Text, TextInput, Pressable, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '../lib/auth-context';
import { Watermark } from '../components/Watermark';

export default function Signup() {
  const [phone, setPhone] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { signup } = useAuth();
  const router = useRouter();

  const handleSignup = async () => {
    setError('');
    
    // Validate 10-digit number
    if (!/^[0-9]{10}$/.test(phone)) {
      setError('Phone number must be exactly 10 digits.');
      return;
    }

    setLoading(true);
    try {
      const result = await signup(phone);
      if (result.success) {
        // Navigate to OTP page
        router.push({
          pathname: '/otp',
          params: { phone, otp: result.otp || '' },
        });
      } else {
        setError('Failed to request verification code.');
      }
    } catch (err: any) {
      setError(err.message || 'Network connection failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View className="flex-1 bg-paper justify-between p-8 relative">
      <Watermark />

          <View className="mt-8">
            <Pressable onPress={() => router.back()} className="mb-8">
              <Text className="text-ink font-mono text-xs uppercase tracking-wider">&lt; BACK</Text>
            </Pressable>

            <Text className="text-[10px] text-inkSoft font-mono tracking-widest uppercase block mb-1">
              STEP 01 // IDENTITY NODE
            </Text>
            <Text className="text-3xl font-mono font-bold text-ink uppercase mb-2">
              REGISTER DEVICE
            </Text>
            <Text className="text-sm text-inkSoft leading-relaxed mb-10">
              Input your mobile phone number. We will generate a secure authorization code for verification.
            </Text>

            {error ? (
              <View className="border border-stampRed bg-stampRed/5 p-3 mb-6 rounded-xs">
                <Text className="text-stampRed font-mono text-xs uppercase">
                  ERROR: {error}
                </Text>
              </View>
            ) : null}

            <View className="space-y-2">
              <Text className="text-[10px] text-ink font-mono uppercase tracking-wider">
                PHONE NUMBER (10-DIGIT INDIA)
              </Text>
              <View className="flex-row items-center border-b-2 border-ink py-2">
                <Text className="text-ink font-mono font-bold text-md mr-3">+91</Text>
                <TextInput
                  value={phone}
                  onChangeText={(txt) => {
                    setError('');
                    setPhone(txt.replace(/[^0-9]/g, '').slice(0, 10));
                  }}
                  keyboardType="phone-pad"
                  className="flex-1 text-ink font-mono text-lg"
                  placeholder="9999999999"
                  placeholderTextColor="#A23B2E40"
                  autoFocus
                />
              </View>
            </View>
          </View>

          <View className="w-full mt-8">
            <Pressable
              onPress={handleSignup}
              disabled={loading || phone.length < 10}
              className={`w-full py-4 items-center justify-center rounded-xs border-2 border-ink ${
                phone.length < 10 || loading ? 'bg-transparent border-ink/30 opacity-50' : 'bg-ink active:bg-inkSoft'
              }`}
            >
              <Text className={`font-mono font-bold text-xs uppercase tracking-widest ${phone.length < 10 ? 'text-ink/40' : 'text-paper'}`}>
                {loading ? 'TRANSMITTING...' : 'GENERATE KEY'}
              </Text>
            </Pressable>
          </View>
        </View>
      );
    }
