import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, Pressable, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useAuth } from '../lib/auth-context';
import { Watermark } from '../components/Watermark';

export default function OtpVerify() {
  const { phone, otp: devOtp } = useLocalSearchParams<{ phone: string; otp?: string }>();
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [countdown, setCountdown] = useState(30);
  const { verifyOtp, isNewUser, signup } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (countdown > 0) {
      const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [countdown]);

  const handleVerify = async () => {
    setError('');
    
    if (code.length < 6) {
      setError('Verification code must be exactly 6 digits.');
      return;
    }

    setLoading(true);
    try {
      await verifyOtp(phone, code);
      // AuthProvider state updates automatically
      // We check where to navigate based on new user state
      // Note: we check isNewUser inside authContext after verify returns
      // In this component, we can fetch state after the promise resolves
    } catch (err: any) {
      setError(err.message || 'Verification failed. Please check the code.');
      setLoading(false);
    }
  };

  // Listen to auth state to navigate
  const { isAuthenticated, user } = useAuth();
  useEffect(() => {
    if (isAuthenticated && user) {
      if (isNewUser || !user.name) {
        router.replace('/profile-setup');
      } else {
        router.replace('/consent');
      }
    }
  }, [isAuthenticated, isNewUser, user]);

  const handleResend = async () => {
    setError('');
    setCountdown(30);
    setCode('');
    try {
      await signup(phone);
    } catch (err: any) {
      setError(err.message || 'Failed to resend code.');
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
              STEP 02 // ACCESS DECRYPT
            </Text>
            <Text className="text-3xl font-mono font-bold text-ink uppercase mb-2">
              VERIFY VERDICT
            </Text>
            <Text className="text-sm text-inkSoft leading-relaxed mb-6">
              Enter the 6-digit cryptographic verification code sent to +91 {phone}.
            </Text>

            {/* Dev mode OTP helper banner */}
            {devOtp ? (
              <View className="border border-warnAmber bg-warnAmber/5 p-3 mb-6 rounded-xs">
                <Text className="text-warnAmber font-mono text-xs uppercase font-bold">
                  DEMO NODE OTP BYPASS: {devOtp}
                </Text>
              </View>
            ) : null}

            {error ? (
              <View className="border border-stampRed bg-stampRed/5 p-3 mb-6 rounded-xs">
                <Text className="text-stampRed font-mono text-xs uppercase">
                  ERROR: {error}
                </Text>
              </View>
            ) : null}

            <View className="space-y-4">
              <Text className="text-[10px] text-ink font-mono uppercase tracking-wider">
                6-DIGIT SECURITY CODE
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
                />
              </View>
            </View>

            {/* Resend link */}
            <View className="mt-6 flex-row items-center justify-between">
              {countdown > 0 ? (
                <Text className="text-[10px] text-inkSoft font-mono uppercase">
                  RESEND AVAILABLE IN {countdown}S
                </Text>
              ) : (
                <Pressable onPress={handleResend}>
                  <Text className="text-ink font-mono text-xs uppercase font-bold underline">
                    RESEND OTP CODE
                  </Text>
                </Pressable>
              )}
            </View>
          </View>

          <View className="w-full mt-8">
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
                {loading ? 'AUTHENTICATING...' : 'ESTABLISH BLOCK'}
              </Text>
            </Pressable>
          </View>
    </View>
  );
}
