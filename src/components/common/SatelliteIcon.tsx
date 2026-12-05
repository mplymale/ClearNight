import React from 'react';
import Svg, { Path, Rect } from 'react-native-svg';

// Satellite with two solar panels and an orbit arc, in the same single-color
// line style as MilkyWayIcon / RingedPlanetIcon for the interest tiles.
export function SatelliteIcon({ size = 24, color = '#fff' }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Rect x={9.5} y={9.5} width={5} height={5} rx={1} fill={color} transform="rotate(45 12 12)" />
      <Rect x={2.5} y={10} width={5} height={4} rx={0.6} stroke={color} strokeWidth={1.4} transform="rotate(45 12 12)" />
      <Rect x={16.5} y={10} width={5} height={4} rx={0.6} stroke={color} strokeWidth={1.4} transform="rotate(45 12 12)" />
      <Path d="M3 20 A 13 13 0 0 1 9 21.5" stroke={color} strokeWidth={1.4} strokeLinecap="round" opacity={0.55} />
    </Svg>
  );
}
