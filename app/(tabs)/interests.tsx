import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useInterests, InterestKey } from '../../src/context/InterestsContext';
import { useAuth } from '../../src/context/AuthContext';
import { track } from '../../src/services/analytics';
import { useNightVision, NV_ACCENT, NV_ACCENT_SOFT, NV_TEXT, NV_TEXT_DIM, NV_TEXT_FAINT } from '../../src/context/NightVisionContext';
import { InterestGrid } from '../../src/components/interests/InterestTile';
import { StarField } from '../../src/components/home/StarField';

// Interests tab: the same picker as onboarding ("What do you chase?").
// Taps save right away.
export default function InterestsScreen() {
  const insets = useSafeAreaInsets();
  const { interests, toggleInterest } = useInterests();
  const { user } = useAuth();
  const onToggle = (k: InterestKey) => {
    track('interest_toggled', user?.id ?? null, { interest: k, on: !interests[k], source: 'interests_tab' });
    toggleInterest(k);
  };
  const { nightVision } = useNightVision();
  const textPrimary = nightVision ? NV_TEXT : '#fff';
  const textDim = nightVision ? NV_TEXT_DIM : 'rgba(255,255,255,0.65)';
  const textFaint = nightVision ? NV_TEXT_FAINT : 'rgba(255,255,255,0.4)';

  return (
    <View style={[styles.container, { backgroundColor: nightVision ? '#150400' : '#080b12' }]}>
      {!nightVision && <StarField intensity={1} count={30} seed={11} />}
      <ScrollView contentContainerStyle={[styles.content, { paddingTop: insets.top + 24 }]} showsVerticalScrollIndicator={false}>
        <Text style={[styles.title, { color: textPrimary }]}>What do you{'\n'}chase?</Text>
        <Text style={[styles.body, { color: textDim }]}>
          Pick a few. They show first on Tonight, and on your home screen when they're up.
        </Text>
        <InterestGrid
          selected={interests}
          onToggle={onToggle}
          accent={nightVision ? NV_ACCENT : undefined}
          accentSoft={nightVision ? NV_ACCENT_SOFT : undefined}
        />
        <Text style={[styles.note, { color: textFaint }]}>Changes save as you tap.</Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingHorizontal: 26, paddingBottom: 32 },
  title: { fontFamily: 'SpaceGrotesk_600SemiBold', fontSize: 30, lineHeight: 34, fontWeight: '600', letterSpacing: -0.6, marginBottom: 10 },
  body: { fontFamily: 'HankenGrotesk_400Regular', fontSize: 15.5, lineHeight: 24, maxWidth: 320, marginBottom: 24 },
  note: { fontFamily: 'HankenGrotesk_400Regular', fontSize: 12.5, marginTop: 16 },
});
