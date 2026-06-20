import React from 'react';
import { View, Text } from 'react-native';
import Svg, { Circle, Path, Text as SvgText, TextPath } from 'react-native-svg';

export function StampVerified({ size = 120 }: { size?: number }) {
  const radius = size * 0.45;
  const center = size / 2;

  return (
    <View className="relative justify-center items-center opacity-85 -rotate-6 my-4" style={{ width: size, height: size }}>
      <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        {/* Scalloped outer circle using dash-array */}
        <Circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke="#2F6F4F"
          strokeWidth="3"
          strokeDasharray="6 4"
        />

        {/* Inner solid circle */}
        <Circle
          cx={center}
          cy={center}
          r={radius - 8}
          fill="none"
          stroke="#2F6F4F"
          strokeWidth="1.5"
        />

        {/* Star details */}
        <Circle
          cx={center}
          cy={center}
          r={2}
          fill="#2F6F4F"
        />

        {/* Path for text to curve around */}
        <Path
          id="textPath"
          d={`M ${center - radius + 12},${center} A ${radius - 12},${radius - 12} 0 1,1 ${center + radius - 12},${center}`}
          fill="none"
        />
      </Svg>

      {/* Inner text labels overlay */}
      <View className="absolute justify-center items-center" style={{ width: size - 30, height: size - 30 }}>
        <Text className="text-verifiedGreen font-mono font-bold text-[10px] uppercase text-center tracking-wider">
          CHAIN
        </Text>
        <Text className="text-verifiedGreen font-mono font-bold text-[13px] uppercase text-center tracking-widest my-0.5">
          VERIFIED
        </Text>
        <Text className="text-verifiedGreen font-mono text-[7px] uppercase text-center tracking-wider">
          HMAC-PROOF
        </Text>
      </View>
    </View>
  );
}
