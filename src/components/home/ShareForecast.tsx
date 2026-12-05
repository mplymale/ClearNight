import React, { useRef, useState } from 'react';
import { Share, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Path } from 'react-native-svg';
import type { DayForecast, Location } from '../../data/mockForecast';
import type { Verdict } from '../../constants/verdicts';
import { AppWordmark } from '../common/AppWordmark';
import { applyTimeFormat, usePreferences } from '../../context/PreferencesContext';
import { track } from '../../services/analytics';

// "Share tonight's forecast": renders a branded card off-screen, snapshots it
// to a PNG and opens the iOS share sheet (Messages, Instagram, AirDrop...).
// The forecast share is the image alone; "Share the app" beside it shares the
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

export function ShareForecast({ loc, day, verdict, color, userId }: {
  loc: Location;
  day: DayForecast;
  verdict: Verdict;
  color: string;
  userId?: string | null;
}) {
  const cardRef = useRef<View>(null);
  const [busy, setBusy] = useState(false);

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
    }
  };

  return (
    <>
      <View style={styles.row}>
        <TouchableOpacity
          style={styles.item}
          onPress={share}
          activeOpacity={0.7}
          disabled={busy}
          hitSlop={{ top: 8, bottom: 8, left: 12, right: 8 }}
          accessibilityRole="button"
          accessibilityLabel="Share this forecast"
        >
          <ShareIcon color={color} />
          <Text style={[styles.rowText, { color }]}>{busy ? 'Preparing…' : 'Share this forecast'}</Text>
        </TouchableOpacity>
        <View style={[styles.sep, { backgroundColor: color }]} />
        <TouchableOpacity
          style={styles.item}
          onPress={shareApp}
          activeOpacity={0.7}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 12 }}
          accessibilityRole="button"
          accessibilityLabel="Share the app"
        >
          <LinkIcon color={color} />
          <Text style={[styles.rowText, { color }]}>Share the app</Text>
        </TouchableOpacity>
      </View>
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
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 14, paddingVertical: 8 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  sep: { width: StyleSheet.hairlineWidth * 2, height: 12, opacity: 0.35 },
  rowText: { fontFamily: 'HankenGrotesk_400Regular', fontSize: 12 },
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
