import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { useAuth } from '../lib/auth-context';

export function TopBar() {
  const { logout, user } = useAuth();

  return (
    <View className="flex-row justify-between items-center bg-paperRaised px-6 py-4 border-b border-paperLine">
      <View className="flex-row items-center space-x-2">
        {/* Simple inline representation of ledger icon */}
        <Text className="text-ink font-mono font-bold text-lg tracking-widest">[ REPUTE ]</Text>
      </View>
      
      {user && (
        <View className="flex-row items-center space-x-4">
          <Text className="text-[10px] text-inkSoft font-mono uppercase">
            {user.phone.slice(0, 4)}...{user.phone.slice(6)}
          </Text>
          <Pressable 
            onPress={logout}
            className="border border-stampRed/40 px-2.5 py-1 rounded-xs"
          >
            <Text className="text-[10px] text-stampRed font-mono uppercase font-bold">DISCONNECT</Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}
