import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { router } from 'expo-router';

// Shown instead of a detail screen whose spot or target isn't there: while
// saved spots are still loading on a cold start (e.g. opened from a
// notification), or when the target is no longer up.
export function ScreenGuard({ loading, message }: { loading: boolean; message: string }) {
  return (
    <View style={styles.wrap}>
      <Text style={styles.text}>{loading ? 'Loading…' : message}</Text>
      {!loading && (
        <TouchableOpacity onPress={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)'))} activeOpacity={0.7} style={styles.btn}>
          <Text style={styles.btnText}>Back</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: '#080b12', alignItems: 'center', justifyContent: 'center', padding: 32, gap: 16 },
  text: { fontFamily: 'HankenGrotesk_400Regular', fontSize: 15, color: 'rgba(255,255,255,0.65)', textAlign: 'center' },
  btn: { paddingHorizontal: 18, paddingVertical: 10, borderRadius: 12, borderWidth: 1, borderColor: 'rgba(255,255,255,0.18)' },
  btnText: { fontFamily: 'HankenGrotesk_500Medium', fontSize: 14, color: '#7ef0d2' },
});
