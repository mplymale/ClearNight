import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const ACCENT = '#7ef0d2';

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      <Text style={styles.body}>{children}</Text>
    </View>
  );
}

export default function PrivacyPolicyScreen() {
  const insets = useSafeAreaInsets();

  return (
    <LinearGradient colors={['#070912', '#0a0e1a']} style={styles.container}>
      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingTop: insets.top + 12, paddingBottom: insets.bottom + 40 }]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.navBar}>
          <TouchableOpacity style={styles.navBack} onPress={() => router.back()} activeOpacity={0.7}>
            <Text style={[styles.navBackChev, { color: ACCENT }]}>‹</Text>
            <Text style={[styles.navBackLabel, { color: ACCENT }]}>Settings</Text>
          </TouchableOpacity>
          <Text style={styles.navTitle}>Privacy Policy</Text>
          <View style={styles.navSpacer} />
        </View>

        <Text style={styles.updated}>Last updated: December 5, 2026</Text>

        <Section title="Overview">
          ClearNight ("we", "our", or "us") is committed to protecting your privacy. This policy explains what information we collect, how we use it, and your choices regarding your data.
        </Section>

        <Section title="Information We Collect">
          {"Location data: We request access to your device's location to generate sky forecasts for your area. When you save a spot, its coordinates are stored on our servers (via Supabase), tied to an anonymous account — no name, email, or other personal information is required.\n\nPurchase data: If you subscribe to ClearNight Premium, Apple handles all payment processing. We receive your subscription status (via RevenueCat) to unlock premium features, but never your payment details."}
        </Section>

        <Section title="How We Use Your Information">
          {"• To generate accurate sky and weather forecasts for your location\n• To deliver push notifications you have opted into\n• To restore your subscription status across devices\n• To improve app performance and fix bugs"}
        </Section>

        <Section title="Data Sharing">
          We do not sell, trade, or rent your personal information to third parties. On the free tier, we show ads through Google AdMob. We also share anonymized, aggregated usage data with PostHog, our analytics provider, to help us understand how the app is used. This includes which screens are opened and basic device details: device model, iOS version, app version and screen size.
        </Section>

        <Section title="Advertising">
          {"If you're on the free tier, ClearNight shows ads served by Google AdMob. These ads are non-personalized — we don't use your activity in other apps or websites to target them.\n\nAdMob may still collect device and advertising identifiers, general device information, and approximate location to serve ads, measure performance, and prevent fraud, as described in Google's Privacy Policy (policies.google.com/privacy). We also share impression-level ad revenue data with RevenueCat, our subscription platform, so ad and subscription income can be tracked together — this is performance data about ad delivery, not additional information about you.\n\nPremium subscribers never see ads."}
        </Section>

        <Section title="Push Notifications">
          If you enable alerts, your device push token is securely stored on our servers to deliver timely sky condition notifications. You can disable notifications at any time in your device settings.
        </Section>

        <Section title="Data Storage">
          {"Your saved locations and alert preferences are stored securely on our servers (Supabase) linked to an anonymous account, so your data is restored if you reinstall the app. No personally identifiable information is required to create this account.\n\nYou can delete your data at any time by contacting us at info@strangeglyph.com."}
        </Section>

        <Section title="Children's Privacy">
          ClearNight is not directed at children under 13. We do not knowingly collect personal information from children under 13.
        </Section>

        <Section title="Changes to This Policy">
          We may update this Privacy Policy from time to time. We will notify you of any significant changes by updating the date at the top of this page.
        </Section>

        <Section title="Contact Us">
          If you have questions about this Privacy Policy, please contact us at info@strangeglyph.com
        </Section>
      </ScrollView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { paddingHorizontal: 20 },

  navBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingBottom: 12,
    gap: 8,
  },
  navBack: { flexDirection: 'row', alignItems: 'center', minWidth: 80, gap: 6 },
  navBackChev: { fontFamily: 'HankenGrotesk_400Regular', fontSize: 28, lineHeight: 32 },
  navBackLabel: { fontFamily: 'HankenGrotesk_500Medium', fontSize: 15 },
  navTitle: {
    flex: 1,
    textAlign: 'center',
    fontFamily: 'SpaceGrotesk_600SemiBold',
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
  navSpacer: { minWidth: 80 },

  updated: {
    fontFamily: 'HankenGrotesk_400Regular',
    fontSize: 12,
    color: 'rgba(255,255,255,0.35)',
    marginBottom: 24,
  },

  section: { marginBottom: 24 },
  sectionTitle: {
    fontFamily: 'SpaceGrotesk_600SemiBold',
    fontSize: 15,
    fontWeight: '600',
    color: '#fff',
    marginBottom: 8,
  },
  body: {
    fontFamily: 'HankenGrotesk_400Regular',
    fontSize: 14,
    color: 'rgba(255,255,255,0.65)',
    lineHeight: 22,
  },
});
