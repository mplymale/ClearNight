import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { CheckIcon } from '../common/CheckIcon';
import { MilkyWayIcon } from '../common/MilkyWayIcon';
import { RingedPlanetIcon } from '../common/RingedPlanetIcon';
import { AuroraIcon } from '../common/AuroraIcon';
import { MeteorIcon } from '../common/MeteorIcon';
import { SatelliteIcon } from '../common/SatelliteIcon';
import type { InterestKey } from '../../context/InterestsContext';

// The interest picker tile, shared by onboarding ("What do you chase?") and
// the Interests tab so both always look the same.

export const INTEREST_ACCENT = '#7ef0d2';
const ACCENT_SOFT = 'rgba(126,240,210,0.14)';

type IconComp = (p: { size?: number; color?: string }) => React.ReactElement;

export interface InterestDef {
  k: InterestKey;
  name: string;
  sub: string;
  Icon?: IconComp;
  /** ✦ is a plain text symbol with no emoji form. (☄ is not: iOS draws it in color.) */
  glyph?: string;
}

export const INTEREST_DEFS: InterestDef[] = [
  { k: 'milky', Icon: MilkyWayIcon, name: 'Milky Way', sub: 'Wide-field core season' },
  { k: 'deep', glyph: '✦', name: 'Deep sky', sub: 'Nebulae & galaxies' },
  { k: 'planets', Icon: RingedPlanetIcon, name: 'Planets', sub: 'Moon, Jupiter, Saturn' },
  { k: 'meteors', Icon: MeteorIcon, name: 'Meteors', sub: 'Showers & fireballs' },
  { k: 'aurora', Icon: AuroraIcon, name: 'Aurora', sub: 'Northern & southern lights' },
  { k: 'space', Icon: SatelliteIcon, name: 'Satellites & launches', sub: 'ISS passes, rockets' },
];

export function InterestTile({ def, on, onPress, accent = INTEREST_ACCENT, accentSoft = ACCENT_SOFT }: {
  def: InterestDef;
  on: boolean;
  onPress: () => void;
  accent?: string;
  accentSoft?: string;
}) {
  return (
    <TouchableOpacity
      style={[styles.pref, on && { borderColor: accent, backgroundColor: accentSoft }]}
      onPress={onPress}
      activeOpacity={0.8}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: on }}
      accessibilityLabel={`${def.name}. ${def.sub}`}
    >
      <View style={[styles.prefCheck, on && { backgroundColor: accent, borderColor: accent }]}>
        {on && <CheckIcon size={12} color="#04130f" strokeWidth={2.8} />}
      </View>
      {def.Icon ? <def.Icon size={24} color="#fff" /> : <Text style={styles.prefGlyph}>{def.glyph}</Text>}
      <Text style={styles.prefName} numberOfLines={2}>{def.name}</Text>
      <Text style={styles.prefSub} numberOfLines={2}>{def.sub}</Text>
    </TouchableOpacity>
  );
}

export function InterestGrid({ selected, onToggle, accent, accentSoft }: {
  selected: Partial<Record<InterestKey, boolean>>;
  onToggle: (k: InterestKey) => void;
  accent?: string;
  accentSoft?: string;
}) {
  return (
    <View style={styles.prefGrid}>
      {INTEREST_DEFS.map((d) => (
        <InterestTile key={d.k} def={d} on={!!selected[d.k]} onPress={() => onToggle(d.k)} accent={accent} accentSoft={accentSoft} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  prefGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 4 },
  pref: {
    width: '47%',
    flexGrow: 1,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    backgroundColor: 'rgba(255,255,255,0.06)',
    paddingVertical: 14,
    paddingHorizontal: 16,
    gap: 6,
    position: 'relative',
  },
  prefCheck: {
    position: 'absolute',
    top: 14,
    right: 14,
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.22)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  prefGlyph: { fontSize: 24, lineHeight: 26, color: '#fff' },
  prefName: { fontFamily: 'SpaceGrotesk_600SemiBold', fontSize: 15, fontWeight: '600', color: '#fff', paddingRight: 22 },
  prefSub: { fontFamily: 'HankenGrotesk_400Regular', fontSize: 11.5, color: 'rgba(255,255,255,0.6)', lineHeight: 15 },
});
