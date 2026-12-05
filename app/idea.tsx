import React from 'react';
import { Keyboard, StyleSheet, Text, TouchableOpacity, TouchableWithoutFeedback, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { useNightVision, NV_ACCENT, NV_CARD, NV_TEXT } from '../src/context/NightVisionContext';
import { useAuth } from '../src/context/AuthContext';
import { IdeaBox } from '../src/components/feedback/IdeaBox';

// Settings > Share an idea: the open "Got an idea for ClearNight?" box on its
// own screen (Mike, Dec 4: its own Settings link, not inside Feedback).
export default function IdeaScreen() {
  const insets = useSafeAreaInsets();
  const { nightVision } = useNightVision();
  const { user } = useAuth();
  const bg = nightVision ? NV_CARD : '#0a0d18';
  const accent = nightVision ? NV_ACCENT : '#7ef0d2';

  return (
    <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
      <View style={[styles.screen, { backgroundColor: bg, paddingTop: insets.top }]}>
        <View style={styles.navBar}>
          <TouchableOpacity style={styles.navBack} onPress={() => router.back()} activeOpacity={0.7}>
            <Text style={[styles.navChev, { color: accent }]}>‹</Text>
            <Text style={[styles.navBackLabel, { color: accent }]}>Settings</Text>
          </TouchableOpacity>
          <Text style={[styles.navTitle, { color: nightVision ? NV_TEXT : '#fff' }]}>Share an idea</Text>
          <View style={styles.navSpacer} />
        </View>
        <View style={{ paddingTop: 8 }}>
          <IdeaBox userId={user?.id ?? null} />
        </View>
      </View>
    </TouchableWithoutFeedback>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  navBar: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 10 },
  navBack: { flexDirection: 'row', alignItems: 'center', minWidth: 80 },
  navChev: { fontSize: 24, lineHeight: 28, marginRight: 2 },
  navBackLabel: { fontSize: 15, fontFamily: 'HankenGrotesk_600SemiBold' },
  navTitle: { flex: 1, textAlign: 'center', fontSize: 17, fontFamily: 'SpaceGrotesk_600SemiBold' },
  navSpacer: { minWidth: 80 },
});
