import React from 'react';
import Svg, { Circle, Path } from 'react-native-svg';

// A meteor: a small head with three trailing streaks, in the same
// single-color line style as AuroraIcon / SatelliteIcon. Replaces the ☄
// text character, which iOS draws as a color emoji.
export function MeteorIcon({ size = 24, color = '#fff' }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Circle cx={7.5} cy={16.5} r={3.2} stroke={color} strokeWidth={1.4} />
      <Path d="M10 14 L20.5 3.5" stroke={color} strokeWidth={1.4} strokeLinecap="round" />
      <Path d="M7 12.6 L13 6" stroke={color} strokeWidth={1.4} strokeLinecap="round" opacity={0.6} />
      <Path d="M11.4 17 L18 10.5" stroke={color} strokeWidth={1.4} strokeLinecap="round" opacity={0.6} />
    </Svg>
  );
}
