import React from 'react';
import Svg, { Line, Path } from 'react-native-svg';

// Aurora curtains over the horizon, drawn in the same single-color line
// style as MilkyWayIcon / RingedPlanetIcon for the interest tiles.
export function AuroraIcon({ size = 24, color = '#fff' }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path d="M4 17 C 4 12, 6 9, 5 4" stroke={color} strokeWidth={1.4} strokeLinecap="round" opacity={0.55} />
      <Path d="M9 17 C 9 11, 11.5 8, 10 2.5" stroke={color} strokeWidth={1.4} strokeLinecap="round" />
      <Path d="M14 17 C 14 12, 16.5 9, 15 4" stroke={color} strokeWidth={1.4} strokeLinecap="round" opacity={0.8} />
      <Path d="M19 17 C 19 13, 21 11, 20 7" stroke={color} strokeWidth={1.4} strokeLinecap="round" opacity={0.55} />
      <Line x1={2} y1={20.5} x2={22} y2={20.5} stroke={color} strokeWidth={1.4} strokeLinecap="round" />
    </Svg>
  );
}
