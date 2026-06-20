import React, { useState } from 'react';
import { View, Text, Pressable, ActivityIndicator, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import * as DocumentPicker from 'expo-document-picker';
import { apiFetch } from '../lib/api';
import { Watermark } from '../components/Watermark';
import { TopBar } from '../components/TopBar';

export default function Upload() {
  const [selectedFile, setSelectedFile] = useState<DocumentPicker.DocumentPickerAsset | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handlePickFile = async () => {
    setError('');
    setSelectedFile(null);
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: 'application/pdf',
        copyToCacheDirectory: true,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const file = result.assets[0];
        if (file.size && file.size > 10 * 1024 * 1024) {
          setError('File size exceeds the 10MB limit.');
          return;
        }
        setSelectedFile(file);
      }
    } catch (err) {
      setError('Failed to select file.');
    }
  };

  const handleUpload = async () => {
    if (!selectedFile) return;

    setError('');
    setLoading(true);

    try {
      const formData = new FormData();
      formData.append('file', {
        uri: selectedFile.uri,
        name: selectedFile.name,
        type: 'application/pdf',
      } as any);

      const response = await apiFetch('/api/statements/upload', {
        method: 'POST',
        body: formData,
        isMultipart: true,
      });

      if (response.success && response.statementId) {
        // Navigate to processing screen
        router.push({
          pathname: '/processing',
          params: { id: response.statementId },
        });
      } else {
        setError(response.error || 'Upload failed.');
      }
    } catch (err: any) {
      setError(err.message || 'File transmission failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View className="flex-1 bg-paper">
      <TopBar />
      <ScrollView contentContainerStyle={{ flexGrow: 1 }} className="p-8 relative">
        <Watermark />

        <Text className="text-[10px] text-inkSoft font-mono tracking-widest uppercase block mb-1">
          STEP 05 // PROOF INGEST
        </Text>
        <Text className="text-3xl font-mono font-bold text-ink uppercase mb-2">
          DEPOSIT STATEMENT
        </Text>
        <Text className="text-sm text-inkSoft leading-relaxed mb-8">
          Select and upload your official bank statement in PDF format (HDFC or SBI supported).
        </Text>

        {error ? (
          <View className="border border-stampRed bg-stampRed/5 p-3 mb-6 rounded-xs">
            <Text className="text-stampRed font-mono text-xs uppercase">
              ERROR: {error}
            </Text>
          </View>
        ) : null}

        {/* File Picker Card */}
        <Pressable
          onPress={handlePickFile}
          disabled={loading}
          className="border-2 border-dashed border-paperLine bg-paperRaised/50 py-12 px-6 items-center justify-center rounded-xs mb-8 active:bg-paperRaised"
        >
          <Text className="text-2xl mb-2 font-mono text-ink">📁</Text>
          {selectedFile ? (
            <View className="items-center">
              <Text className="text-ink font-mono font-bold text-xs uppercase text-center" numberOfLines={1}>
                {selectedFile.name}
              </Text>
              <Text className="text-[10px] text-inkSoft font-mono mt-1">
                {((selectedFile.size || 0) / (1024 * 1024)).toFixed(2)} MB
              </Text>
            </View>
          ) : (
            <View className="items-center">
              <Text className="text-ink font-mono font-bold text-xs uppercase text-center">
                CHOOSE STATEMENT PDF
              </Text>
              <Text className="text-[10px] text-inkSoft font-mono mt-1 text-center">
                MAXIMUM SIZE: 10MB
              </Text>
            </View>
          )}
        </Pressable>

        <View className="border border-paperLine p-4 bg-paperRaised mb-8">
          <Text className="text-[10px] text-ink font-mono font-bold uppercase mb-1">
            PRIVACY GUARANTEE:
          </Text>
          <Text className="text-[9px] text-inkSoft leading-normal font-sans">
            Only earnings transactions matching known gig-service platforms (Swiggy, Zomato, Uber, etc.) are recorded. All other transaction descriptions are discarded immediately after local classification.
          </Text>
        </View>

        <View className="mt-auto">
          {selectedFile ? (
            <Pressable
              onPress={handleUpload}
              disabled={loading}
              className="w-full bg-ink py-4 items-center justify-center rounded-xs border-2 border-ink active:bg-inkSoft"
            >
              {loading ? (
                <View className="flex-row items-center justify-center space-x-2">
                  <ActivityIndicator size="small" color="#ECE6D6" />
                  <Text className="text-paper font-mono font-bold text-xs uppercase tracking-widest ml-2">
                    INGESTING...
                  </Text>
                </View>
              ) : (
                <Text className="text-paper font-mono font-bold text-xs uppercase tracking-widest">
                  PROCESS STATEMENT
                </Text>
              )}
            </Pressable>
          ) : (
            <View className="border border-ink/20 py-4 items-center justify-center rounded-xs opacity-50">
              <Text className="text-ink/40 font-mono font-bold text-xs uppercase tracking-widest">
                SELECT A FILE TO PROCEED
              </Text>
            </View>
          )}
        </View>
      </ScrollView>
    </View>
  );
}
