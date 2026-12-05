import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useInterests, InterestKey, Interests } from '../../src/context/InterestsContext';
import { useAuth } from '../../src/context/AuthContext';
import { track } from '../../src/services/analytics';
import { useNightVision, NV_ACCENT, NV_ACCENT_SOFT, NV_TEXT, NV_TEXT_DIM, NV_TEXT_FAINT } from '../../src/context/NightVisionContext';
import { InterestGrid } from '../../src/components/interests/InterestTile';
import { StarField } from '../../src/components/home/StarField';

// Interests tab: the same picker as onboarding ("What do you chase?").
// Taps change a draft, saved by the Save button (disabled until something
// differs from what's saved; Mike, Dec 4) or on leaving the tab (Dec 5).
export default function InterestsScreen() {
  const insets = useSafeAreaInsets();
  const { interests, setInterests } = useInterests();
  const { user } = useAuth();
  const [draft, setDraft] = useState<Interests>(interests);
  const [justSaved, setJustSaved] = useState(false);
  const keys = Object.keys(interests) as InterestKey[];
  const changed = keys.filter((k) => !!draft[k] !== !!interests[k]);
  const dirty = changed.length > 0;
  const dirtyRef = useRef(dirty);
  dirtyRef.current = dirty;

  // Saved interests load a moment after launch: follow them until the
  // person starts editing.
  useEffect(() => {
    if (!dirtyRef.current) setDraft(interests);
  }, [interests]);

  const onToggle = (k: InterestKey) => {
    setJustSaved(false);
    setDraft((d) => ({ ...d, [k]: !d[k] }));
  };
  const save = (how: 'button' | 'left_tab' = 'button') => {
    if (!dirty) return;
    const on = keys.filter((k) => draft[k]);
    track('interests_set', user?.id ?? null, { source: 'interests_tab', interests: on, count: on.length, changed, how });
    setInterests(draft);
    setJustSaved(true);
  };
  // Leaving the tab with changes pending saves them, so nothing a person
  // picked is lost because they didn't press the button (Mike, Dec 5).
  const saveRef = useRef(save);
  saveRef.current = save;
  useFocusEffect(useCallback(() => () => saveRef.current('left_tab'), []));
  const { nightVision } = useNightVision();
  const accent = nightVision ? NV_ACCENT : '#7ef0d2';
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
          selected={draft}
          onToggle={onToggle}
          accent={nightVision ? NV_ACCENT : undefined}
          accentSoft={nightVision ? NV_ACCENT_SOFT : undefined}
        />
        <TouchableOpacity
          style={[styles.saveBtn, { backgroundColor: accent, opacity: dirty ? 1 : 0.35 }]}
          onPress={() => save('button')}
          disabled={!dirty}
          activeOpacity={0.85}
          accessibilityRole="button"
          accessibilityState={{ disabled: !dirty }}
        >
          <Text style={styles.saveText}>{dirty ? 'Save changes' : justSaved ? 'Saved' : 'Save'}</Text>
        </TouchableOpacity>
        {dirty && <Text style={[styles.note, { color: textFaint }]}>Not saved yet. Leaving this tab saves them too.</Text>}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingHorizontal: 26, paddingBottom: 32 },
  title: { fontFamily: 'SpaceGrotesk_600SemiBold', fontSize: 30, lineHeight: 34, fontWeight: '600', letterSpacing: -0.6, marginBottom: 10 },
  body: { fontFamily: 'HankenGrotesk_400Regular', fontSize: 15.5, lineHeight: 24, maxWidth: 320, marginBottom: 24 },
  note: { fontFamily: 'HankenGrotesk_400Regular', fontSize: 12.5, marginTop: 12, textAlign: 'center' },
  saveBtn: { height: 52, borderRadius: 16, alignItems: 'center', justifyContent: 'center', marginTop: 22 },
  saveText: { fontFamily: 'HankenGrotesk_600SemiBold', fontSize: 16, fontWeight: '600', color: '#04130f' },
});
