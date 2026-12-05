import React, { useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLocations } from '../../src/context/LocationsContext';
import { useInterests } from '../../src/context/InterestsContext';
import { useNightVision, NV_ACCENT, NV_BORDER, NV_CARD, NV_TEXT, NV_TEXT_DIM } from '../../src/context/NightVisionContext';
import { VERDICTS } from '../../src/constants/verdicts';
import { HourByHour } from '../../src/components/home/BottomSheet';
import { TargetSections } from '../../src/components/targets/TargetSections';

// Tonight tab: tonight's hour-by-hour plus every target for the spot shown on
// Forecast, followed interests first and the rest under "More targets".
export default function TonightScreen() {
  const insets = useSafeAreaInsets();
  const { locations, activeLocIndex, hydrated, refreshAll } = useLocations();
  const { interests } = useInterests();
  const { nightVision } = useNightVision();
  const [refreshing, setRefreshing] = useState(false);

  const bg = nightVision ? '#150400' : '#080b12';
  const textPrimary = nightVision ? NV_TEXT : '#fff';
  const textDim = nightVision ? NV_TEXT_DIM : 'rgba(255,255,255,0.55)';
  const cardBg = nightVision ? NV_CARD : 'rgba(255,255,255,0.04)';
  const cardBorder = nightVision ? NV_BORDER : 'rgba(255,255,255,0.09)';

  const idx = Math.min(activeLocIndex, Math.max(0, locations.length - 1));
  const loc = locations[idx];

  if (!hydrated || !loc) {
    return (
      <View style={[styles.container, styles.center, { backgroundColor: bg, paddingTop: insets.top }]}>
        <Text style={[styles.emptyText, { color: textDim }]}>{hydrated ? 'Add a spot to see tonight’s sky.' : 'Loading your spots…'}</Text>
      </View>
    );
  }

  const day = loc.days[0];
  const verdict = VERDICTS[day.verdict];
  const accent = nightVision ? NV_ACCENT : verdict.accent;

  const onRefresh = async () => {
    setRefreshing(true);
    try { await refreshAll(); } finally { setRefreshing(false); }
  };

  return (
    <View style={[styles.container, { backgroundColor: bg }]}>
      <ScrollView
        contentContainerStyle={[styles.content, { paddingTop: insets.top + 12 }]}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={accent} />}
      >
        {/* The full spot name, wrapping if it has to; the score sits below it
            so a long name is never cut short to make room (Mike, Dec 5). */}
        <View style={styles.header}>
          <Text style={[styles.kicker, { color: textDim }]}>Tonight · {day.date}</Text>
          <Text style={[styles.title, { color: textPrimary }]} numberOfLines={3}>{loc.name}</Text>
          <View style={[styles.verdict, { borderColor: accent }]}>
            <Text style={[styles.verdictText, { color: accent }]}>{verdict.label} · {day.score}</Text>
          </View>
        </View>

        <View style={[styles.card, { backgroundColor: cardBg, borderColor: cardBorder }]}>
          <HourByHour day={day} verdict={verdict} />
        </View>

        <TargetSections idx={idx} followed={interests} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { alignItems: 'center', justifyContent: 'center' },
  emptyText: { fontFamily: 'HankenGrotesk_400Regular', fontSize: 15 },
  content: { paddingHorizontal: 16, paddingBottom: 32 },
  header: { marginBottom: 16 },
  kicker: { fontFamily: 'HankenGrotesk_500Medium', fontSize: 12, letterSpacing: 0.4 },
  title: { fontFamily: 'SpaceGrotesk_600SemiBold', fontSize: 28, lineHeight: 33, fontWeight: '600', letterSpacing: -0.4, marginTop: 2 },
  verdict: { alignSelf: 'flex-start', borderWidth: 1, borderRadius: 14, paddingHorizontal: 10, paddingVertical: 5, marginTop: 10 },
  verdictText: { fontFamily: 'SpaceGrotesk_600SemiBold', fontSize: 12, fontWeight: '600', letterSpacing: 0.4 },
  card: { borderRadius: 18, borderWidth: 1, padding: 14, marginBottom: 22 },
});
