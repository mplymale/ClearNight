import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { formatMiles } from '../../services/geo';
import { useAuth } from '../../context/AuthContext';
import { track } from '../../services/analytics';
import { LaunchView, RADIUS_MI, VISIBILITY_LABEL } from '../../services/launches';

// Rocket launches inside the "Satellites & Launches" section: a row for each
// launch tonight (tap for details) and a "next launch near you" card so the
// section is never empty.

interface Colors {
  cardBg: string;
  cardBorder: string;
  textPrimary: string;
  textDim: string;
  textFaint: string;
  likely: string;
  maybe: string;
}

const WEEKDAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTH = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const SIZE_WORD = { heavy: 'Heavy rocket', medium: 'Medium rocket', small: 'Small rocket' } as const;

function clock(ms: number): string {
  const d = new Date(ms);
  let h = d.getHours();
  const period = h < 12 ? 'am' : 'pm';
  h = h % 12;
  if (h === 0) h = 12;
  return `${h}:${String(d.getMinutes()).padStart(2, '0')}${period}`;
}

function when(l: LaunchView, fmt: (s: string) => string): string {
  const d = new Date(l.netMs);
  const date = `${WEEKDAY[d.getDay()]} ${MONTH[d.getMonth()]} ${d.getDate()}`;
  return l.timeKnown ? `${date}, ${fmt(clock(l.netMs))}` : `${date}, time not set`;
}

/** The launch to feature: one you may see in the next 6 nights, else the nearest. */
export function featuredLaunch(launches: LaunchView[]): { launch: LaunchView; seeable: boolean } | null {
  const later = launches.filter((l) => l.night !== 0);
  const seeable = later.find((l) => l.night > 0 && l.visibility !== 'no');
  if (seeable) return { launch: seeable, seeable: true };
  const nearest = later.reduce<LaunchView | null>((best, l) => (!best || l.miles < best.miles ? l : best), null);
  return nearest ? { launch: nearest, seeable: false } : null;
}

export function LaunchesBlock({ launches, colors, fmt }: { launches: LaunchView[]; colors: Colors; fmt: (s: string) => string }) {
  const [open, setOpen] = useState<string | null>(null);
  const { user } = useAuth();
  const tonight = launches.filter((l) => l.night === 0);
  const featured = featuredLaunch(launches);
  const visColor = (v: LaunchView['visibility']) => (v === 'likely' ? colors.likely : v === 'maybe' ? colors.maybe : colors.textFaint);

  return (
    <View>
      {tonight.map((l) => {
        const expanded = open === l.id;
        return (
          <TouchableOpacity
            key={l.id}
            style={[styles.row, { backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]}
            activeOpacity={0.8}
            onPress={() => {
              if (!expanded) track('launch_opened', user?.id ?? null, { rocket: l.rocket, mission: l.mission, visibility: l.visibility, miles: Math.round(l.miles), size: l.size });
              setOpen(expanded ? null : l.id);
            }}
            accessibilityRole="button"
            accessibilityState={{ expanded }}
          >
            <View style={styles.rowTop}>
              <Text style={[styles.rowName, { color: colors.textPrimary }]} numberOfLines={1}>{l.rocket} launch</Text>
              <Text style={[styles.rowTag, { color: visColor(l.visibility) }]}>{VISIBILITY_LABEL[l.visibility].toUpperCase()}</Text>
            </View>
            {!!l.mission && <Text style={[styles.rowSub, { color: colors.textDim }]} numberOfLines={1}>{l.mission}</Text>}
            <Text style={[styles.rowMeta, { color: colors.textDim }]}>
              T-0 <Text style={[styles.bold, { color: colors.textPrimary }]}>{l.timeKnown ? fmt(clock(l.netMs)) : 'not set'}</Text>
              {'  '}<Text style={[styles.bold, { color: colors.textPrimary }]}>{formatMiles(l.miles)} {l.look}</Text>
              {'  '}{l.reason}
            </Text>
            {expanded && (
              <View style={styles.more}>
                <Text style={[styles.moreLine, { color: colors.textDim }]}>{l.site}{l.padName ? ` · ${l.padName}` : ''}</Text>
                <Text style={[styles.moreLine, { color: colors.textDim }]}>
                  {SIZE_WORD[l.size]}: plume can show up to ~{RADIUS_MI[l.size]} mi away. Look {l.look}, low at first, then climbing.
                </Text>
                {l.cloud != null && <Text style={[styles.moreLine, { color: colors.textDim }]}>Clouds here at launch: {Math.round(l.cloud)}%</Text>}
                <Text style={[styles.moreLine, { color: colors.textFaint }]}>Status: {l.status || 'unknown'}. Launch times often slip; check before heading out.</Text>
              </View>
            )}
          </TouchableOpacity>
        );
      })}

      {featured && (
        <View style={[styles.card, { backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]}>
          <Text style={[styles.cardLabel, { color: colors.textFaint }]}>
            {featured.seeable ? 'LAUNCH YOU MAY SEE' : 'NEXT LAUNCH NEAR YOU'}
          </Text>
          <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>{featured.launch.rocket}{featured.launch.mission ? ` · ${featured.launch.mission}` : ''}</Text>
          <Text style={[styles.cardLine, { color: colors.textDim }]}>{when(featured.launch, fmt)} · {featured.launch.site}</Text>
          <Text style={[styles.cardLine, { color: colors.textDim }]}>
            {formatMiles(featured.launch.miles)} {featured.launch.look} ·{' '}
            <Text style={{ color: visColor(featured.launch.visibility) }}>{VISIBILITY_LABEL[featured.launch.visibility]}</Text>
            {featured.launch.visibility === 'likely' ? '' : `: ${featured.launch.reason}`}
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { borderRadius: 16, borderWidth: 1, padding: 14, marginBottom: 8, gap: 2 },
  rowTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  rowName: { fontFamily: 'SpaceGrotesk_600SemiBold', fontSize: 17, fontWeight: '600', letterSpacing: -0.2, flex: 1 },
  rowTag: { fontFamily: 'SpaceGrotesk_600SemiBold', fontSize: 11, fontWeight: '600', letterSpacing: 0.6 },
  rowSub: { fontFamily: 'HankenGrotesk_400Regular', fontSize: 12 },
  rowMeta: { fontFamily: 'HankenGrotesk_400Regular', fontSize: 12, marginTop: 4 },
  bold: { fontFamily: 'HankenGrotesk_600SemiBold', fontWeight: '600' },
  more: { marginTop: 10, gap: 4 },
  moreLine: { fontFamily: 'HankenGrotesk_400Regular', fontSize: 12, lineHeight: 17 },
  card: { borderRadius: 16, borderWidth: 1, padding: 16, gap: 4 },
  cardLabel: { fontFamily: 'HankenGrotesk_500Medium', fontSize: 10.5, letterSpacing: 0.9 },
  cardTitle: { fontFamily: 'HankenGrotesk_500Medium', fontSize: 15 },
  cardLine: { fontFamily: 'HankenGrotesk_400Regular', fontSize: 12.5, lineHeight: 18 },
});
