import React, { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import Constants from 'expo-constants';
import { supabase } from '../../lib/supabase';
import { track } from '../../services/analytics';
import { useNightVision, NV_ACCENT, NV_BORDER, NV_TEXT, NV_TEXT_DIM } from '../../context/NightVisionContext';

// "What should we build next?" — a one-tap vote at the top of the Feedback
// screen (Settings > Feedback). Deliberately not on the home screen, so it
// never interrupts anyone (Mike, Dec 4).
//
// The options are ideas for AFTER this release. Edit this list to change what
// people vote on; keep each `key` stable once shipped so old votes still group
// together in Supabase.
export const FEATURE_VOTE_OPTIONS: { key: string; label: string }[] = [
  { key: 'observing_log', label: 'Observing log' },
  { key: 'eclipse_alerts', label: 'Eclipse & planet alerts' },
  { key: 'apple_watch', label: 'Apple Watch' },
  { key: 'planet_finder', label: 'Planet finder' },
];
const OTHER_KEY = 'other';

type Phase = 'loading' | 'ask' | 'other' | 'sending' | 'voted' | 'error';

function labelFor(choice: string) {
  if (choice === OTHER_KEY) return 'your own idea';
  return FEATURE_VOTE_OPTIONS.find((o) => o.key === choice)?.label ?? choice;
}

export function FeatureVoteCard({ userId }: { userId: string | null }) {
  const { nightVision } = useNightVision();
  const [phase, setPhase] = useState<Phase>('loading');
  const [otherText, setOtherText] = useState('');
  const [currentVote, setCurrentVote] = useState<string | null>(null);
  const [lastChoice, setLastChoice] = useState<string | null>(null);

  // Show the person's existing vote, if any, so they can see or change it.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (!userId) { setPhase('ask'); return; }
      const { data } = await supabase.from('feature_votes').select('choice, other_text').eq('user_id', userId).maybeSingle();
      if (cancelled) return;
      if (data?.choice) {
        setCurrentVote(data.choice);
        setOtherText(data.other_text ?? '');
        setPhase('voted');
      } else {
        setPhase('ask');
      }
    })();
    return () => { cancelled = true; };
  }, [userId]);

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
    track('feature_vote', userId, { choice, hasText: !!other, changed: currentVote != null });
    setCurrentVote(choice);
    setPhase('voted');
  }

  const accent = nightVision ? NV_ACCENT : '#7ef0d2';
  const textPrimary = nightVision ? NV_TEXT : '#fff';
  const textDim = nightVision ? NV_TEXT_DIM : 'rgba(255,255,255,0.65)';
  const cardBg = nightVision ? 'rgba(255,60,0,0.06)' : 'rgba(255,255,255,0.045)';
  const border = nightVision ? NV_BORDER : 'rgba(255,255,255,0.12)';

  return (
    <View style={styles.wrap}>
      <View style={[styles.card, { backgroundColor: cardBg, borderColor: border }]}>
        <Text style={[styles.title, { color: textPrimary }]}>What should we build next?</Text>

        {phase === 'loading' ? (
          <ActivityIndicator color={accent} style={styles.spinner} />
        ) : phase === 'voted' && currentVote ? (
          <View style={styles.row}>
            <Text style={[styles.sub, { color: textDim, flex: 1 }]}>
              Thanks! You voted for {labelFor(currentVote)}.
            </Text>
            <TouchableOpacity onPress={() => setPhase('ask')} activeOpacity={0.7} style={styles.linkBtn}>
              <Text style={[styles.link, { color: accent }]}>Change</Text>
            </TouchableOpacity>
          </View>
        ) : phase === 'other' ? (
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
              <TouchableOpacity onPress={() => setPhase(currentVote ? 'voted' : 'ask')} activeOpacity={0.7} style={styles.linkBtn}>
                <Text style={[styles.link, { color: textDim }]}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => submit(OTHER_KEY, otherText)}
                disabled={otherText.trim().length === 0}
                activeOpacity={0.8}
                style={[styles.sendBtn, { backgroundColor: accent, opacity: otherText.trim().length === 0 ? 0.4 : 1 }]}
              >
                <Text style={styles.sendText}>Send</Text>
              </TouchableOpacity>
            </View>
          </>
        ) : (
          <>
            <Text style={[styles.sub, { color: textDim }]}>One tap. It helps decide what comes next.</Text>
            <View style={styles.chips}>
              {FEATURE_VOTE_OPTIONS.map((o) => (
                <TouchableOpacity
                  key={o.key}
                  onPress={() => submit(o.key)}
                  disabled={phase === 'sending'}
                  activeOpacity={0.75}
                  style={[styles.chip, { borderColor: o.key === currentVote ? accent : border }]}
                >
                  <Text style={[styles.chipText, { color: textPrimary }]}>{o.label}</Text>
                </TouchableOpacity>
              ))}
              <TouchableOpacity
                onPress={() => setPhase('other')}
                disabled={phase === 'sending'}
                activeOpacity={0.75}
                style={[styles.chip, { borderColor: currentVote === OTHER_KEY ? accent : border }]}
              >
                <Text style={[styles.chipText, { color: textDim }]}>Something else…</Text>
              </TouchableOpacity>
            </View>
            {phase === 'sending' ? <ActivityIndicator color={accent} style={styles.spinner} /> : null}
            {phase === 'error' ? (
              <TouchableOpacity onPress={() => (lastChoice ? submit(lastChoice, otherText) : setPhase('ask'))} activeOpacity={0.7} style={styles.linkBtn}>
                <Text style={[styles.link, { color: accent }]}>Couldn't send. Tap to retry.</Text>
              </TouchableOpacity>
            ) : null}
          </>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingHorizontal: 16, paddingBottom: 12 },
  card: { borderRadius: 18, borderWidth: 1, paddingVertical: 15, paddingHorizontal: 16, gap: 8 },
  title: { fontSize: 16, fontFamily: 'SpaceGrotesk_600SemiBold' },
  sub: { fontSize: 13, fontFamily: 'HankenGrotesk_400Regular' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 },
  chip: { borderWidth: 1, borderRadius: 999, paddingVertical: 7, paddingHorizontal: 12 },
  chipText: { fontSize: 13, fontFamily: 'HankenGrotesk_600SemiBold' },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 },
  linkBtn: { paddingVertical: 6 },
  link: { fontSize: 13, fontFamily: 'HankenGrotesk_600SemiBold' },
  spinner: { alignSelf: 'flex-start', marginTop: 4 },
  input: { borderWidth: 1, borderRadius: 12, padding: 10, minHeight: 64, fontSize: 14, textAlignVertical: 'top' },
  sendBtn: { borderRadius: 999, paddingVertical: 8, paddingHorizontal: 18 },
  sendText: { color: '#04130f', fontSize: 14, fontFamily: 'HankenGrotesk_600SemiBold' },
});
