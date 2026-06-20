import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

export function Watermark() {
  return (
    <View style={styles.container} pointerEvents="none">
      {Array.from({ length: 24 }).map((_, i) => (
        <Text key={`wm-${i}`} style={styles.text}>
          SYNTHETIC DATA — DEMO ONLY
        </Text>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    zIndex: 50,
    overflow: 'hidden',
    flexDirection: 'row',
    flexWrap: 'wrap',
    opacity: 0.03,
    justifyContent: 'center',
    alignItems: 'center',
  },
  text: {
    fontFamily: 'monospace',
    fontSize: 12,
    fontWeight: 'bold',
    margin: 32,
    transform: [{ rotate: '-12deg' }],
    textTransform: 'uppercase',
    color: '#1B2A4A',
  },
});
