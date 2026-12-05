import React from 'react';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

// Tab bar glyphs, single-color line style (1.6 stroke) to sit with the
// interest icons. 24x24.
type P = { size?: number; color?: string };

export function ForecastTabIcon({ size = 24, color = '#fff' }: P) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path d="M3 18 A 9 9 0 0 1 21 18" stroke={color} strokeWidth={1.6} strokeLinecap="round" />
      <Path d="M2 21 H22" stroke={color} strokeWidth={1.6} strokeLinecap="round" />
      <Circle cx={15.5} cy={11} r={1.8} fill={color} />
    </Svg>
  );
}

export function TonightTabIcon({ size = 24, color = '#fff' }: P) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path d="M15.5 4.5 A 8 8 0 1 0 19.5 15 A 6.5 6.5 0 0 1 15.5 4.5 Z" stroke={color} strokeWidth={1.6} strokeLinejoin="round" />
      <Path d="M19 3.5 V7.5 M17 5.5 H21" stroke={color} strokeWidth={1.4} strokeLinecap="round" />
    </Svg>
  );
}

export function MapTabIcon({ size = 24, color = '#fff' }: P) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path d="M3 6.5 L9 4 L15 6.5 L21 4 V17.5 L15 20 L9 17.5 L3 20 Z" stroke={color} strokeWidth={1.6} strokeLinejoin="round" />
      <Path d="M9 4 V17.5 M15 6.5 V20" stroke={color} strokeWidth={1.4} />
    </Svg>
  );
}

export function InterestsTabIcon({ size = 24, color = '#fff' }: P) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Rect x={3.5} y={3.5} width={7} height={7} rx={2} stroke={color} strokeWidth={1.6} />
      <Rect x={13.5} y={3.5} width={7} height={7} rx={2} stroke={color} strokeWidth={1.6} />
      <Rect x={3.5} y={13.5} width={7} height={7} rx={2} stroke={color} strokeWidth={1.6} />
      <Path d="M17 13.8 L18.1 16 L20.5 16.3 L18.8 17.9 L19.2 20.3 L17 19.2 L14.8 20.3 L15.2 17.9 L13.5 16.3 L15.9 16 Z" stroke={color} strokeWidth={1.3} strokeLinejoin="round" />
    </Svg>
  );
}

/** Red-light eye for the night vision toggle. */
export function NightVisionIcon({ size = 22, color = '#fff' }: P) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path d="M2.5 12 C 5 7, 9 5, 12 5 C 15 5, 19 7, 21.5 12 C 19 17, 15 19, 12 19 C 9 19, 5 17, 2.5 12 Z" stroke={color} strokeWidth={1.6} strokeLinejoin="round" />
      <Circle cx={12} cy={12} r={3} fill={color} />
    </Svg>
  );
}
