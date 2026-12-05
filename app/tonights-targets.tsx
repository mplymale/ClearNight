import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLocations } from '../src/context/LocationsContext';
import { useNightVision, NV_ACCENT, NV_TEXT } from '../src/context/NightVisionContext';
import { TargetSections } from '../src/components/targets/TargetSections';

// Full list of tonight's targets for one spot (all categories). The Tonight
// tab shows the same list with followed interests first.
export default function TonightsSkyScreen() {
  const insets = useSafeAreaInsets();
  const { locIndex } = useLocalSearchParams<{ locIndex: string }>();
  const { locations } = useLocations();
  const { nightVision } = useNightVision();
  const nvAccent = nightVision ? NV_ACCENT : '#7ef0d2';
  const containerBg = nightVision ? '#150400' : '#080b12';
  const textPrimary = nightVision ? NV_TEXT : '#fff';
  const idx = Number(locIndex ?? 0);

  if (!locations[idx]) {
    return (
      <View style={[styles.container, { paddingTop: insets.top, backgroundColor: containerBg }]}>
        <Text style={styles.empty}>No location data.</Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, { paddingTop: insets.top, backgroundColor: containerBg }]}>
      <View style={styles.nav}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()} activeOpacity={0.7}>
          <Text style={[styles.backChev, { color: nvAccent }]}>‹</Text>
          <Text style={[styles.backLabel, { color: nvAccent }]}>Tonight</Text>
        </TouchableOpacity>
        <Text style={[styles.navTitle, { color: textPrimary }]}>Tonight's Targets</Text>
        <TouchableOpacity style={styles.navRight} onPress={() => router.back()} activeOpacity={0.7}>
          <Text style={[styles.doneBtn, { color: nvAccent }]}>Done</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + 32 }]}
        showsVerticalScrollIndicator={false}
      >
        <TargetSections idx={idx} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#080b12',
  },
  nav: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minWidth: 70,
  },
  backChev: {
    fontFamily: 'HankenGrotesk_400Regular',
    fontSize: 28,
    lineHeight: 32,
  },
  backLabel: {
    fontFamily: 'HankenGrotesk_500Medium',
    fontSize: 15,
    color: '#7ef0d2',
  },
  navTitle: {
    flex: 1,
    fontFamily: 'SpaceGrotesk_600SemiBold',
    fontSize: 17,
    fontWeight: '600',
    color: '#fff',
    textAlign: 'center',
  },
  navRight: {
    minWidth: 70,
    alignItems: 'flex-end',
  },
  doneBtn: {
    fontFamily: 'HankenGrotesk_500Medium',
    fontSize: 16,
    color: '#7ef0d2',
  },
  list: {
    paddingHorizontal: 16,
    paddingTop: 4,
  },
  empty: {
    color: 'rgba(255,255,255,0.5)',
    fontFamily: 'HankenGrotesk_400Regular',
    fontSize: 14,
    textAlign: 'center',
    marginTop: 40,
  },
});
