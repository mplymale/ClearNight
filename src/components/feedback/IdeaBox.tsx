import React, { useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import Constants from 'expo-constants';
import { supabase } from '../../lib/supabase';
import { track } from '../../services/analytics';
import { useNightVision, NV_ACCENT, NV_BORDER, NV_TEXT, NV_TEXT_DIM } from '../../context/NightVisionContext';

// "Got an idea for ClearNight?" — an open text box at the top of the Feedback
// screen (Settings > Feedback). Not on the home screen, so it never
// interrupts (Mike, Dec 4). Ideas go to the `feature_ideas` table, private to
// the developer; people can send as many as they like.
const MAX_LEN = 1000;

type Phase = 'idle' | 'sending' | 'sent' | 'error';

export function IdeaBox({ userId }: { userId: string | null }) {
  const { nightVision } = useNightVision();
  const [text, setText] = useState('');
  const [phase, setPhase] = useState<Phase>('idle');

  const trimmed = text.trim();
  const canSend = trimmed.length > 0 && phase !== 'sending' && !!userId;

  async function send() {
    if (!canSend || !userId) return;
    setPhase('sending');
    const { error } = await supabase.from('feature_ideas').insert({
      user_id: userId,
      idea: trimmed.slice(0, MAX_LEN),
      app_version: Constants.expoConfig?.version ?? null,
    });
    if (error) { setPhase('error'); return; }
    // Length only: the idea text itself stays in Supabase, not in analytics.
    track('idea_submitted', userId, { length: trimmed.length });
    setText('');
    setPhase('sent');
  }

  const accent = nightVision ? NV_ACCENT : '#7ef0d2';
  const textPrimary = nightVision ? NV_TEXT : '#fff';
  const textDim = nightVision ? NV_TEXT_DIM : 'rgba(255,255,255,0.65)';
  const cardBg = nightVision ? 'rgba(255,60,0,0.06)' : 'rgba(255,255,255,0.045)';
  const border = nightVision ? NV_BORDER : 'rgba(255,255,255,0.12)';

  return (
    <View style={styles.wrap}>
      <View style={[styles.card, { backgroundColor: cardBg, borderColor: border }]}>
        <Text style={[styles.title, { color: textPrimary }]}>Got an idea for ClearNight?</Text>
        <Text style={[styles.sub, { color: textDim }]}>
          {phase === 'sent' ? 'Thanks! It went straight to the developer. Send another anytime.' : 'Tell us what you would like to see next.'}
        </Text>
        <TextInput
          value={text}
          onChangeText={(t) => { setText(t); if (phase === 'sent' || phase === 'error') setPhase('idle'); }}
          placeholder="Your idea"
          placeholderTextColor={textDim}
          maxLength={MAX_LEN}
          multiline
          editable={phase !== 'sending'}
          style={[styles.input, { color: textPrimary, borderColor: border }]}
        />
        <View style={styles.row}>
          {phase === 'error' ? (
            <Text style={[styles.note, { color: accent }]}>Couldn't send. Check your connection and try again.</Text>
          ) : (
            <Text style={[styles.note, { color: textDim }]}>{text.length > MAX_LEN - 100 ? `${MAX_LEN - text.length} left` : ''}</Text>
          )}
          <TouchableOpacity
            onPress={send}
            disabled={!canSend}
            activeOpacity={0.8}
            style={[styles.sendBtn, { backgroundColor: accent, opacity: canSend ? 1 : 0.4 }]}
          >
            {phase === 'sending' ? <ActivityIndicator color="#04130f" /> : <Text style={styles.sendText}>Send</Text>}
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingHorizontal: 16, paddingBottom: 12 },
  card: { borderRadius: 18, borderWidth: 1, paddingVertical: 15, paddingHorizontal: 16, gap: 8 },
  title: { fontSize: 16, fontFamily: 'SpaceGrotesk_600SemiBold' },
  sub: { fontSize: 13, fontFamily: 'HankenGrotesk_400Regular' },
  input: {
    borderWidth: 1, borderRadius: 12, padding: 10, minHeight: 80, maxHeight: 160,
    fontSize: 14, fontFamily: 'HankenGrotesk_400Regular', textAlignVertical: 'top',
  },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 },
  note: { flex: 1, fontSize: 12, fontFamily: 'HankenGrotesk_400Regular' },
  sendBtn: { borderRadius: 999, minWidth: 72, alignItems: 'center', paddingVertical: 8, paddingHorizontal: 18 },
  sendText: { color: '#04130f', fontSize: 14, fontFamily: 'HankenGrotesk_600SemiBold' },
});
