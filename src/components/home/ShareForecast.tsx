import React, { useRef, useState } from 'react';
import { Share, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle, Path } from 'react-native-svg';
import type { DayForecast, Location } from '../../data/mockForecast';
import type { Verdict } from '../../constants/verdicts';
import { AppWordmark } from '../common/AppWordmark';
import { applyTimeFormat, usePreferences } from '../../context/PreferencesContext';
import { track } from '../../services/analytics';

// "Share tonight's forecast": renders a branded card off-screen, snapshots it
// to a PNG and opens the iOS share sheet (Messages, Instagram, AirDrop...).
// The forecast share is the image alone; "The app" beside it shares the
// App Store link alone. Mixing the two in one share made each get in the
// other's way.

const APP_STORE_URL = 'https://apps.apple.com/app/id6788958981';

const CARD_W = 360;
const CARD_H = 450;

function ShareIcon({ color }: { color: string }) {
  return (
    <Svg width={15} height={15} viewBox="0 0 24 24" fill="none">
      <Path d="M12 15V3.5M12 3.5L7.5 8M12 3.5L16.5 8" stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
      <Path d="M5 12.5V19a1.5 1.5 0 0 0 1.5 1.5h11A1.5 1.5 0 0 0 19 19v-6.5" stroke={color} strokeWidth={1.8} strokeLinecap="round" />
    </Svg>
  );
}

function LinkIcon({ color }: { color: string }) {
  return (
    <Svg width={15} height={15} viewBox="0 0 24 24" fill="none">
      <Path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
      <Path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

export function ShareCard({ loc, day, verdict }: { loc: Location; day: DayForecast; verdict: Verdict }) {
  const { use24h } = usePreferences();
  const windowLabel = day.window?.label ? applyTimeFormat(day.window.label, use24h) : null;
  const when = day.day === 'Tonight' ? `Tonight · ${day.date}` : `${day.day} · ${day.date}`;
  const stats: [string, string][] = [
    [`${day.cloud}%`, 'CLOUD'],
    [`${day.seeingN}/5`, 'SEEING'],
    [String(day.bortle), 'BORTLE'],
    [`${100 - day.moon}%`, 'DARK'],
  ];
  return (
    <LinearGradient colors={verdict.sky} style={styles.card}>
      <Text style={styles.when}>{when}</Text>
      <Text style={styles.place} numberOfLines={2}>{loc.name}</Text>
      {!!loc.region && <Text style={styles.region} numberOfLines={1}>{loc.region}</Text>}

      <View style={styles.scoreRow}>
        <View style={[styles.scoreRing, { borderColor: verdict.accent }]}>
          <Text style={styles.score}>{day.score}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[styles.verdict, { color: verdict.accent }]}>{verdict.label}</Text>
          <Text style={styles.window}>{windowLabel ? `Best window ${windowLabel}` : 'No clear window'}</Text>
        </View>
      </View>

      <View style={styles.stats}>
        {stats.map(([value, label]) => (
          <View key={label} style={styles.stat}>
            <Text style={styles.statValue}>{value}</Text>
            <Text style={styles.statLabel}>{label}</Text>
          </View>
        ))}
      </View>

      <View style={styles.footer}>
        <AppWordmark height={22} />
        <View style={styles.footerRight}>
          <Text style={styles.footerText}>Stargazing forecast app</Text>
          <Text style={styles.footerText}>Free on the App Store</Text>
        </View>
      </View>
    </LinearGradient>
  );
}

// Bell and map pin for the action chips (same drawings the Forecast screen used).
function BellIcon({ active, color }: { active: boolean; color: string }) {
  return (
    <Svg width={15} height={15} viewBox="0 0 24 24" fill="none">
      <Path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" fill={active ? color : 'none'} fillOpacity={active ? 0.25 : 0} />
      <Path d="M13.73 21a2 2 0 0 1-3.46 0" stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

function MapPinIcon({ color }: { color: string }) {
  return (
    <Svg width={15} height={15} viewBox="0 0 24 24" fill="none">
      <Path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11Z" stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
      <Circle cx={12} cy={10} r={2.5} stroke={color} strokeWidth={1.8} />
    </Svg>
  );
}

function CloseIcon({ color }: { color: string }) {
  return (
    <Svg width={13} height={13} viewBox="0 0 24 24" fill="none">
      <Path d="M6 6l12 12M18 6L6 18" stroke={color} strokeWidth={2} strokeLinecap="round" />
    </Svg>
  );
}

// Accent colours are 6-digit hex, so a 2-digit alpha can be appended.
function tint(color: string, alphaHex: string, fallback: string) {
  return /^#[0-9a-f]{6}$/i.test(color) ? `${color}${alphaHex}` : fallback;
}

function Chip({ label, a11y, color, icon, onPress, disabled, narrow }: {
  label?: string;
  a11y: string;
  color: string;
  icon: React.ReactNode;
  onPress: () => void;
  disabled?: boolean;
  narrow?: boolean;
}) {
  return (
    <TouchableOpacity
      style={[
        styles.chip,
        narrow ? styles.chipNarrow : styles.chipWide,
        { borderColor: tint(color, '52', 'rgba(255,255,255,0.3)'), backgroundColor: tint(color, '14', 'rgba(255,255,255,0.07)') },
      ]}
      onPress={onPress}
      activeOpacity={0.7}
      disabled={disabled}
      // The chip is 36 tall; the slop brings the touch target to 44.
      hitSlop={{ top: 4, bottom: 4, left: 2, right: 2 }}
      accessibilityRole="button"
      accessibilityLabel={a11y}
    >
      {icon}
      {!!label && <Text style={[styles.chipText, { color }]} numberOfLines={1}>{label}</Text>}
    </TouchableOpacity>
  );
}

// The Forecast screen's action row: Alert, Map and Share as one row of chips.
// Share swaps the row for its two choices (the forecast image, or the App
// Store link) instead of opening a system sheet, so it stays in the app's
// colours in night vision and needs no popover anchor on iPad.
export function ForecastActions({ loc, day, verdict, color, userId, onMap, onAlert, alertActive }: {
  loc: Location;
  day: DayForecast;
  verdict: Verdict;
  color: string;
  userId?: string | null;
  onMap: () => void;
  /** Left out for free accounts, which have no alerts: the Alert chip is then not shown. */
  onAlert?: () => void;
  alertActive?: boolean;
}) {
  const cardRef = useRef<View>(null);
  const [busy, setBusy] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);

  const share = async () => {
    if (busy) return;
    setBusy(true);
    try {
      // Loaded on demand: it is a native module.
      const { captureRef } = require('react-native-view-shot') as typeof import('react-native-view-shot');
      const uri = await captureRef(cardRef, { format: 'png', quality: 1, result: 'tmpfile', width: CARD_W * 3, height: CARD_H * 3 });
      // The image alone. Text or a link alongside it makes Messages add a big
      // App Store preview above the card, Facebook drop the card, and Copy
      // take the text instead of the picture (seen on device, Dec 5).
      const result = await Share.share({ url: uri });
      // iOS says whether the sheet was completed or cancelled, and where it went.
      if (result.action === Share.sharedAction) {
        track('forecast_shared', userId, { verdict: day.verdict, score: day.score, to: result.activityType ?? null });
      } else {
        track('forecast_share_cancelled', userId, { verdict: day.verdict, score: day.score });
      }
    } catch (e) {
      // Sharing is a nice-to-have: if the snapshot or sheet fails, only report it.
      track('forecast_share_failed', userId, { message: String((e as Error)?.message ?? e).slice(0, 120) });
    } finally {
      setBusy(false);
      setShareOpen(false);
    }
  };

  // The App Store link by itself, for telling someone about the app.
  const shareApp = async () => {
    try {
      const result = await Share.share({ url: APP_STORE_URL });
      if (result.action === Share.sharedAction) {
        track('app_shared', userId, { to: result.activityType ?? null });
      } else {
        track('app_share_cancelled', userId, {});
      }
    } catch (e) {
      track('app_share_failed', userId, { message: String((e as Error)?.message ?? e).slice(0, 120) });
    } finally {
      setShareOpen(false);
    }
  };

  return (
    <>
      {shareOpen ? (
        <View style={styles.row}>
          <Chip label={busy ? 'Preparing…' : 'This forecast'} a11y="Share this forecast" color={color} icon={<ShareIcon color={color} />} onPress={share} disabled={busy} />
          <Chip label="The app" a11y="Share the app" color={color} icon={<LinkIcon color={color} />} onPress={shareApp} disabled={busy} />
          <Chip narrow a11y="Close share options" color={color} icon={<CloseIcon color={color} />} onPress={() => setShareOpen(false)} disabled={busy} />
        </View>
      ) : (
        <View style={styles.row}>
          {!!onAlert && (
            <Chip label={alertActive ? 'Alert set' : 'Alert'} a11y={alertActive ? 'Alert set for this location' : 'Set an alert for this location'} color={color} icon={<BellIcon active={!!alertActive} color={color} />} onPress={onAlert} />
          )}
          <Chip label="Map" a11y="See this spot on the dark sky map" color={color} icon={<MapPinIcon color={color} />} onPress={onMap} />
          <Chip
            label="Share"
            a11y="Share"
            color={color}
            icon={<ShareIcon color={color} />}
            onPress={() => {
              track('forecast_share_opened', userId ?? null, {});
              setShareOpen(true);
            }}
          />
        </View>
      )}
      {/* Off-screen, but in the view tree so it can be snapshotted. */}
      <View style={styles.offscreen} pointerEvents="none">
        <View ref={cardRef} collapsable={false}>
          <ShareCard loc={loc} day={day} verdict={verdict} />
        </View>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, marginTop: 12 },
  chip: { height: 36, borderRadius: 12, borderWidth: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, paddingHorizontal: 8 },
  chipWide: { flex: 1 },
  chipNarrow: { width: 40 },
  chipText: { fontFamily: 'HankenGrotesk_500Medium', fontSize: 13, fontWeight: '500' },
  offscreen: { position: 'absolute', left: -10000, top: 0, width: CARD_W, height: CARD_H },
  card: { width: CARD_W, height: CARD_H, padding: 28, justifyContent: 'space-between' },
  when: { fontFamily: 'HankenGrotesk_500Medium', fontSize: 13, letterSpacing: 0.6, color: 'rgba(255,255,255,0.65)' },
  place: { fontFamily: 'SpaceGrotesk_600SemiBold', fontSize: 30, lineHeight: 34, fontWeight: '600', color: '#fff', letterSpacing: -0.5, marginTop: 6 },
  region: { fontFamily: 'HankenGrotesk_400Regular', fontSize: 14, color: 'rgba(255,255,255,0.6)', marginTop: 2 },
  scoreRow: { flexDirection: 'row', alignItems: 'center', gap: 18 },
  scoreRing: { width: 96, height: 96, borderRadius: 48, borderWidth: 3, alignItems: 'center', justifyContent: 'center' },
  score: { fontFamily: 'SpaceGrotesk_600SemiBold', fontSize: 40, fontWeight: '600', color: '#fff' },
  verdict: { fontFamily: 'SpaceGrotesk_600SemiBold', fontSize: 26, fontWeight: '600', letterSpacing: -0.3 },
  window: { fontFamily: 'HankenGrotesk_400Regular', fontSize: 14, color: 'rgba(255,255,255,0.75)', marginTop: 4 },
  stats: { flexDirection: 'row', gap: 8 },
  stat: { flex: 1, borderRadius: 14, borderWidth: 1, borderColor: 'rgba(255,255,255,0.14)', backgroundColor: 'rgba(255,255,255,0.06)', paddingVertical: 12, alignItems: 'center', gap: 3 },
  statValue: { fontFamily: 'SpaceGrotesk_600SemiBold', fontSize: 18, fontWeight: '600', color: '#fff' },
  statLabel: { fontFamily: 'HankenGrotesk_400Regular', fontSize: 9.5, letterSpacing: 0.9, color: 'rgba(255,255,255,0.55)' },
  footer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  footerRight: { alignItems: 'flex-end', gap: 1 },
  footerText: { fontFamily: 'HankenGrotesk_400Regular', fontSize: 11, color: 'rgba(255,255,255,0.55)' },
});
