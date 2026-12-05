import React from 'react';
import Svg, { G, Line, Path, Rect } from 'react-native-svg';

// Satellite (body + two solar panels on struts) with an orbit arc, in the
// same single-color line style as MilkyWayIcon / RingedPlanetIcon.
export function SatelliteIcon({ size = 24, color = '#fff' }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <G transform="rotate(-35 12 11)">
        <Rect x={9.75} y={8.5} width={4.5} height={5} rx={1} fill={color} />
        <Line x1={7.6} y1={11} x2={9.75} y2={11} stroke={color} strokeWidth={1.4} />
        <Line x1={14.25} y1={11} x2={16.4} y2={11} stroke={color} strokeWidth={1.4} />
        <Rect x={2.2} y={8.6} width={5.4} height={4.8} rx={0.6} stroke={color} strokeWidth={1.4} />
        <Rect x={16.4} y={8.6} width={5.4} height={4.8} rx={0.6} stroke={color} strokeWidth={1.4} />
      </G>
      <Path d="M4 20.5 C 8 22, 16 22, 20 20.5" stroke={color} strokeWidth={1.4} strokeLinecap="round" opacity={0.55} />
    </Svg>
  );
}
