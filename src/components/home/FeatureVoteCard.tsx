import React, { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import { supabase } from '../../lib/supabase';
import { track } from '../../services/analytics';
import { useNightVision, NV_ACCENT, NV_BORDER, NV_CARD, NV_TEXT, NV_TEXT_DIM } from '../../context/NightVisionContext';

// "What should we build next?" — a one-tap vote on the home screen.
//
// The options are ideas for AFTER this release (everything on the Dec 4 list
// ships in it). Edit this list to change what people vote on; keep each
// `key` stable once shipped so old votes still group together in Supabase.
export const FEATURE_VOTE_OPTIONS: { key: string; label: string }[] = [
  { key: 'observing_log', label: 'Observing log' },
  { key: 'eclipse_alerts', label: 'Eclipse & planet alerts' },
  { key: 'apple_watch', label: 'Apple Watch' },
  { key: 'planet_finder', label: 'Planet finder' },
];
const OTHER_KEY = 'other';

const OPENS_KEY = 'featureVote.opens';
const STATE_KEY = 'featureVote.state'; // 'voted' | 'dismissed:<epoch ms>'
const MIN_OPENS = 3; // not on first run: people need to have used the app
const SNOOZE_MS = 30 * 24 * 60 * 60 * 1000; // "Not now" hides it for 30 days

type Phase = 'hidden' | 'ask' | 'other' | 'sending' | 'thanks' | 'error';

export function FeatureVoteCard({ userId, accent }: { userId: string | null; accent: string }) {
  const { nightVision } = useNightVision();
  const [phase, setPhase] = useState<Phase>('hidden');
  const [otherText, setOtherText] = useState('');
  const [lastChoice, setLastChoice] = useState<string | null>(null);

  // Count one open per mount of the home screen and decide whether to ask.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const opens = Number(await AsyncStorage.getItem(OPENS_KEY)) || 0;
        await AsyncStorage.setItem(OPENS_KEY, String(opens + 1));
        const state = await AsyncStorage.getItem(STATE_KEY);
        if (state === 'voted') return;
        if (state?.startsWith('dismissed:') && Date.now() - Number(state.slice(10)) < SNOOZE_MS) return;
        if (opens + 1 >= MIN_OPENS && !cancelled) setPhase('ask');
      } catch {
        // Storage failure: just don't show the card.
      }
    })();
    return () => { cancelled = true; };
  }, []);

  async function submit(choice: string, text?: string) {
    if (!userId) { setPhase('error'); return; }
    setLastChoice(choice);
    setPhase('sending');
    const other = choice === OTHER_KEY ? (text ?? '').trim().slice(0, 500) || null : null;
    const { error } = await supabase.from('feature_votes').upsert(
      {
        user_id: userId,
        choice,
        other_text: other,
        app_version: Constants.expoConfig?.version ?? null,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'user_id' },
    );
    if (error) { setPhase('error'); return; }
    track('feature_vote', userId, { choice, hasText: !!other });
    await AsyncStorage.setItem(STATE_KEY, 'voted').catch(() => {});
    setPhase('thanks');
    setTimeout(() => setPhase('hidden'), 2500);
  }

  async function dismiss() {
    await AsyncStorage.setItem(STATE_KEY, `dismissed:${Date.now()}`).catch(() => {});
    setPhase('hidden');
  }

  if (phase === 'hidden') return null;

  const a = nightVision ? NV_ACCENT : accent;
  const textPrimary = nightVision ? NV_TEXT : '#fff';
  const textDim = nightVision ? NV_TEXT_DIM : 'rgba(255,255,255,0.65)';
  const cardBg = nightVision ? NV_CARD : 'rgba(255,255,255,0.045)';
  const border = nightVision ? NV_BORDER : 'rgba(255,255,255,0.12)';

  return (
    <View style={styles.wrap}>
      <View style={[styles.card, { backgroundColor: cardBg, borderColor: border }]}>
        {phase === 'thanks' ? (
          <Text style={[styles.title, { color: textPrimary }]}>Thanks! That helps decide what comes next.</Text>
        ) : (
          <>
            <Text style={[styles.title, { color: textPrimary }]}>What should we build next?</Text>
            <Text style={[styles.sub, { color: textDim }]}>One tap. It helps decide what comes next.</Text>

            {phase === 'other' ? (
              <>
                <TextInput
                  value={otherText}
                  onChangeText={setOtherText}
                  placeholder="Tell us your idea"
                  placeholderTextColor={textDim}
                  maxLength={500}
                  multiline
                  autoFocus
                  style={[styles.input, { color: textPrimary, borderColor: border }]}
                />
                <View style={styles.row}>
                  <TouchableOpacity onPress={() => setPhase('ask')} activeOpacity={0.7} style={styles.linkBtn}>
                    <Text style={[styles.link, { color: textDim }]}>Back</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => submit(OTHER_KEY, otherText)}
                    disabled={otherText.trim().length === 0}
                    activeOpacity={0.8}
                    style={[styles.sendBtn, { backgroundColor: a, opacity: otherText.trim().length === 0 ? 0.4 : 1 }]}
                  >
                    <Text style={styles.sendText}>Send</Text>
                  </TouchableOpacity>
                </View>
              </>
            ) : (
              <>
                <View style={styles.chips}>
                  {FEATURE_VOTE_OPTIONS.map((o) => (
                    <TouchableOpacity
                      key={o.key}
                      onPress={() => submit(o.key)}
                      disabled={phase === 'sending'}
                      activeOpacity={0.75}
                      style={[styles.chip, { borderColor: a }]}
                    >
                      <Text style={[styles.chipText, { color: textPrimary }]}>{o.label}</Text>
                    </TouchableOpacity>
                  ))}
                  <TouchableOpacity
                    onPress={() => setPhase('other')}
                    disabled={phase === 'sending'}
                    activeOpacity={0.75}
                    style={[styles.chip, { borderColor: border }]}
                  >
                    <Text style={[styles.chipText, { color: textDim }]}>Something else…</Text>
                  </TouchableOpacity>
                </View>
                <View style={styles.row}>
                  {phase === 'sending' ? <ActivityIndicator color={a} /> : null}
                  {phase === 'error' ? (
                    <TouchableOpacity onPress={() => lastChoice ? submit(lastChoice, otherText) : setPhase('ask')} activeOpacity={0.7} style={styles.linkBtn}>
                      <Text style={[styles.link, { color: a }]}>Couldn't send. Tap to retry.</Text>
                    </TouchableOpacity>
                  ) : <View />}
                  <TouchableOpacity onPress={dismiss} activeOpacity={0.7} style={styles.linkBtn}>
                    <Text style={[styles.link, { color: textDim }]}>Not now</Text>
                  </TouchableOpacity>
                </View>
              </>
            )}
          </>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingHorizontal: 18, paddingTop: 12 },
  card: { borderRadius: 18, borderWidth: 1, paddingVertical: 15, paddingHorizontal: 16, gap: 8 },
  title: { fontSize: 15, fontWeight: '700' },
  sub: { fontSize: 13 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 },
  chip: { borderWidth: 1, borderRadius: 999, paddingVertical: 7, paddingHorizontal: 12 },
  chipText: { fontSize: 13, fontWeight: '600' },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 4 },
  linkBtn: { paddingVertical: 6 },
  link: { fontSize: 13, fontWeight: '600' },
  input: { borderWidth: 1, borderRadius: 12, padding: 10, minHeight: 64, fontSize: 14, textAlignVertical: 'top' },
  sendBtn: { borderRadius: 999, paddingVertical: 8, paddingHorizontal: 18 },
  sendText: { color: '#04130f', fontWeight: '700', fontSize: 14 },
});
