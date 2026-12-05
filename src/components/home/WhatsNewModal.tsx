import React, { useEffect, useRef, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { track } from '../../services/analytics';
import { Modal, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AuroraIcon } from '../common/AuroraIcon';
import { MeteorIcon } from '../common/MeteorIcon';
import { SatelliteIcon } from '../common/SatelliteIcon';
import { MapTabIcon, NightVisionIcon, TonightTabIcon, InterestsTabIcon } from '../nav/TabIcons';

// One-time "What's new" sheet for this release, shown over Forecast after the
// intro animation to people who had the app before. New installs finish
// onboarding instead, which marks it seen (markWhatsNewSeen).

export const WHATS_NEW_KEY = 'cn.whatsNew.seen.1.1.0';
const WHATS_NEW_VERSION = '1.1.0';

export function markWhatsNewSeen() {
  AsyncStorage.setItem(WHATS_NEW_KEY, '1').catch(() => {});
}

const ACCENT = '#7ef0d2';

type IconComp = (p: { size?: number; color?: string }) => React.ReactElement;


// A home screen widget: a rounded tile with a score ring in it.
function WidgetIcon({ size = 22, color = '#fff' }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Rect x={3.5} y={3.5} width={17} height={17} rx={4.5} stroke={color} strokeWidth={1.4} />
      <Circle cx={10} cy={12.5} r={3.4} stroke={color} strokeWidth={1.4} />
      <Path d="M15.5 10.5h2M15.5 14.5h2" stroke={color} strokeWidth={1.4} strokeLinecap="round" opacity={0.6} />
    </Svg>
  );
}

const ITEMS: { Icon: IconComp; title: string; body: string }[] = [
  { Icon: TonightTabIcon, title: 'Tonight', body: 'Hour-by-hour and every target in one place, with what you follow first.' },
  { Icon: MeteorIcon, title: 'Meteor shower peaks', body: 'Countdown to the peak, how bright the Moon will be, and alerts only near the peak.' },
  { Icon: SatelliteIcon, title: 'Space stations and launches', body: 'ISS and Tiangong passes with a heads-up 10 minutes before, plus rocket launches near you, whether you can see them, and alerts before the ones you can.' },
  { Icon: AuroraIcon, title: 'Aurora', body: 'NOAA’s Kp forecast for your spots, and what it takes to see it from there.' },
  { Icon: MapTabIcon, title: 'Dark sky map', body: 'A worldwide light pollution map, built by ClearNight. Tap anywhere for its measured Bortle class, and save a spot in one tap. Your spots now use measured sky brightness too.' },
  { Icon: WidgetIcon, title: 'Home screen widget', body: 'Tonight’s score for the spot you choose, right on your home screen. Hold the widget and tap Edit Widget to pick the spot.' },
  { Icon: InterestsTabIcon, title: 'Interests', body: 'Change what you chase anytime. Aurora and satellites are on for you; turn them off there.' },
  { Icon: NightVisionIcon, title: 'Night vision, one tap', body: 'The red button in the tab bar keeps your eyes dark-adapted.' },
];

export function WhatsNewModal({ ready }: { ready: boolean }) {
  const insets = useSafeAreaInsets();
  const [visible, setVisible] = useState(false);
  const { user } = useAuth();
  const userRef = useRef<string | null>(null);
  userRef.current = user?.id ?? null;

  useEffect(() => {
    if (!ready) return;
    let cancelled = false;
    AsyncStorage.getItem(WHATS_NEW_KEY)
      .then((seen) => {
        // A short pause so it lands after the intro's cross-fade, not during it.
        if (!seen && !cancelled) setTimeout(() => {
          if (cancelled) return;
          setVisible(true);
          track('whats_new_shown', userRef.current, { version: WHATS_NEW_VERSION });
        }, 500);
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [ready]);

  const close = (how: 'x' | 'got_it' | 'back') => {
    setVisible(false);
    markWhatsNewSeen();
    track('whats_new_dismissed', userRef.current, { version: WHATS_NEW_VERSION, how });
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={() => close('back')} statusBarTranslucent>
      <View style={styles.backdrop}>
        <View style={[styles.sheet, { marginTop: insets.top + 24, marginBottom: insets.bottom + 24 }]}>
          <View style={styles.headRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.kicker}>WHAT’S NEW</Text>
              <Text style={styles.title}>More to look up for</Text>
            </View>
            <TouchableOpacity
              onPress={() => close('x')}
              style={styles.closeBtn}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              accessibilityRole="button"
              accessibilityLabel="Close what's new"
            >
              <Text style={styles.closeX}>✕</Text>
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.list} contentContainerStyle={{ gap: 16 }} showsVerticalScrollIndicator={false}>
            {ITEMS.map(({ Icon, title, body }) => (
              <View key={title} style={styles.item}>
                <View style={styles.iconWrap}><Icon size={22} color={ACCENT} /></View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.itemTitle}>{title}</Text>
                  <Text style={styles.itemBody}>{body}</Text>
                </View>
              </View>
            ))}
          </ScrollView>

          <TouchableOpacity style={styles.cta} onPress={() => close('got_it')} activeOpacity={0.85} accessibilityRole="button">
            <Text style={styles.ctaText}>Got it</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(2,4,10,0.72)', justifyContent: 'center', paddingHorizontal: 18 },
  sheet: { backgroundColor: '#0e121c', borderRadius: 24, borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)', padding: 22, maxHeight: '88%' },
  headRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, marginBottom: 18 },
  kicker: { fontFamily: 'HankenGrotesk_500Medium', fontSize: 11, letterSpacing: 1.2, color: ACCENT, marginBottom: 4 },
  title: { fontFamily: 'SpaceGrotesk_600SemiBold', fontSize: 24, fontWeight: '600', color: '#fff', letterSpacing: -0.4 },
  closeBtn: { width: 32, height: 32, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.08)', alignItems: 'center', justifyContent: 'center' },
  closeX: { color: 'rgba(255,255,255,0.8)', fontSize: 14 },
  list: { flexGrow: 0 },
  item: { flexDirection: 'row', gap: 14, alignItems: 'flex-start' },
  iconWrap: { width: 40, height: 40, borderRadius: 12, backgroundColor: 'rgba(126,240,210,0.10)', alignItems: 'center', justifyContent: 'center' },
  itemTitle: { fontFamily: 'SpaceGrotesk_600SemiBold', fontSize: 15, fontWeight: '600', color: '#fff', marginBottom: 2 },
  itemBody: { fontFamily: 'HankenGrotesk_400Regular', fontSize: 13, lineHeight: 18, color: 'rgba(255,255,255,0.62)' },
  cta: { marginTop: 20, height: 50, borderRadius: 14, backgroundColor: ACCENT, alignItems: 'center', justifyContent: 'center' },
  ctaText: { fontFamily: 'HankenGrotesk_600SemiBold', fontSize: 16, fontWeight: '600', color: '#04130f' },
});
