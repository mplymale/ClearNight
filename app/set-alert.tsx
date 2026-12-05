import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ThreshPreset } from '../src/components/common/ThreshPreset';
import { useLocations } from '../src/context/LocationsContext';
import { useAlerts, AlertPreference } from '../src/context/AlertsContext';
import { useAuth } from '../src/context/AuthContext';
import { track } from '../src/services/analytics';
import { isStationName } from '../src/services/satellites';
import { LAUNCH_ALERT_LABEL } from '../src/services/launches';
import { targetKey } from '../src/services/targetKeys';
import { ScreenGuard } from '../src/components/common/ScreenGuard';
import { usePreferences } from '../src/context/PreferencesContext';
import { useNightVision, NV_ACCENT, NV_BORDER, NV_CARD, NV_TEXT, NV_TEXT_DIM, NV_TEXT_FAINT } from '../src/context/NightVisionContext';

const NIGHTS_OPTIONS: { key: AlertPreference['nightsMode']; label: string }[] = [
  { key: 'any', label: 'Any clear night' },
  { key: 'weekends', label: 'Weekends only' },
  { key: 'pick', label: 'Pick nights' },
];

const TIMING_OPTIONS: { key: AlertPreference['timing']; label: string }[] = [
  { key: 'evening', label: 'Evening of' },
  { key: 'dayBefore', label: 'Day before' },
];

export default function SetAlertScreen() {
  const { locIndex } = useLocalSearchParams<{ locIndex: string }>();
  const { locations, hydrated } = useLocations();
  if (!locations[Number(locIndex ?? 0)]) return <ScreenGuard loading={!hydrated} message="That spot isn't saved anymore." />;
  return <SetAlertContent />;
}

function SetAlertContent() {
  const insets = useSafeAreaInsets();
  const { locIndex, type, objIndex, objectName } = useLocalSearchParams<{
    locIndex: string;
    type: 'location' | 'prime' | 'object';
    objIndex?: string;
    objectName?: string;
  }>();
  const { locations } = useLocations();
  const { nightVision } = useNightVision();
  const nvAccent = nightVision ? NV_ACCENT : '#7ef0d2';
  const containerBg = nightVision ? '#150400' : '#080b12';
  const cardBg = nightVision ? NV_CARD : 'rgba(255,255,255,0.04)';
  const cardBorder = nightVision ? NV_BORDER : 'rgba(255,255,255,0.10)';
  const textPrimary = nightVision ? NV_TEXT : '#fff';
  const textDim = nightVision ? NV_TEXT_DIM : 'rgba(255,255,255,0.65)';
  const textFaint = nightVision ? NV_TEXT_FAINT : 'rgba(255,255,255,0.4)';
  const { saveAlertPreference, getAlert, clearAlert } = useAlerts();
  const { user } = useAuth();
  const { pushEnabled } = usePreferences();

  const loc = locations[Number(locIndex) ?? 0];
  const isLocation = type === 'location';
  const isPrime = type === 'prime';
  // Prefer the name (list positions change nightly). Targets that come and
  // go (aurora, space stations) can be alerted on nights they aren't up, so
  // fall back to the name alone.
  const objByName = objectName ? loc.objects.find((o) => o.name === objectName) : undefined;
  const obj = isLocation ? null : isPrime ? loc.prime
    : (objByName ?? loc.objects[Number(objIndex)] ?? (objectName ? { name: objectName } : undefined));

  const alertKey = isLocation
    ? `alert-loc-${locIndex}`
    : `alert-${targetKey(locIndex, isPrime ? 'prime' : 'object', isPrime ? null : obj)}`;
  const alertLabel = isLocation ? loc.name : (objectName ?? obj?.name ?? '');
  const existing = getAlert(alertKey)?.preference;
  // Station passes and the aurora alert on their own conditions, not on the
  // night score, so the score picker is hidden and the wording says when
  // the alert really arrives.
  const isAurora = !isLocation && !isPrime && alertLabel === 'Aurora';
  const isStation = !isLocation && !isPrime && isStationName(alertLabel);
  // Launch alerts come from the server and have nothing to tune: the screen
  // explains them and offers on / off.
  const isLaunch = !isLocation && !isPrime && alertLabel === LAUNCH_ALERT_LABEL;
  const ownCriteria = isAurora || isStation || isLaunch;

  const [threshold, setThreshold] = useState(existing?.threshold ?? 70);
  const [nightsMode, setNightsMode] = useState<AlertPreference['nightsMode']>(existing?.nightsMode ?? 'any');
  const [pickedDays, setPickedDays] = useState<Set<number>>(new Set(existing?.pickedDays ?? []));
  const [timing, setTiming] = useState<AlertPreference['timing']>(existing?.timing ?? 'evening');

  function togglePickedDay(i: number) {
    setPickedDays((prev) => {
      const next = new Set(prev);
      if (next.has(i)) next.delete(i);
      else next.add(i);
      return next;
    });
  }

  function handleRemoveLaunchAlert() {
    clearAlert(alertKey);
    track('alert_removed', user?.id ?? null, { objectName: alertLabel, category: 'launches', source: 'set_alert' });
    router.back();
  }

  function handleSetAlert() {
    if (!isLaunch && nightsMode === 'pick' && pickedDays.size === 0) return;
    const preference: AlertPreference = isLaunch
      ? { threshold: 0, nightsMode: 'any', timing: 'evening' }
      : {
      threshold,
      nightsMode,
      pickedDays: nightsMode === 'pick' ? Array.from(pickedDays) : undefined,
      timing,
    };
    saveAlertPreference(alertKey, alertLabel, isLocation ? 'location' : 'target', preference);
    // After the save, so the early return above means only real writes count.
    // `isUpdate` splits a fresh alert from someone retuning an existing one.
    track('alert_set', user?.id ?? null, {
      alertType: isLocation ? 'location' : 'target',
      targetKind: type,
      threshold,
      nightsMode,
      pickedDayCount: nightsMode === 'pick' ? pickedDays.size : 0,
      timing,
      isUpdate: existing != null,
      // Which object, for target alerts: same planKey format as
      // object-detail's `target_added`, so the two events join.
      objectName: isLocation ? undefined : alertLabel,
      category: isLocation ? undefined : isPrime ? 'prime'
        : ((obj as { category?: string } | undefined)?.category
          ?? (isLaunch ? 'launches' : objectName === 'Aurora' ? 'aurora' : objectName && isStationName(objectName) ? 'satellites' : 'other')),
      planKey: isLocation ? undefined : targetKey(locIndex, isPrime ? 'prime' : 'object', isPrime ? null : obj),
    });
    router.back();
  }

  return (
    <View style={[styles.container, { paddingTop: insets.top, backgroundColor: containerBg }]}>
      {/* Nav */}
      <View style={styles.nav}>
        <TouchableOpacity onPress={() => router.back()} activeOpacity={0.7} style={styles.backBtn}>
          <Text style={[styles.backChev, { color: nvAccent }]}>‹</Text>
          <Text style={[styles.backLabel, { color: nvAccent }]}>Back</Text>
        </TouchableOpacity>
        <Text style={[styles.navTitle, { color: textPrimary }]}>Set Alert</Text>
        <View style={styles.navRight} />
      </View>

      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + 40 }]}
        showsVerticalScrollIndicator={false}
      >
        <Text style={[styles.eyebrow, { color: nvAccent }]}>
          {isLocation ? 'LOCATION ALERT' : 'NOTIFY ME ABOUT'}
        </Text>
        <Text style={[styles.objectName, { color: textPrimary }, !isLocation && !ownCriteria && { marginBottom: 24 }]}>{alertLabel}</Text>
        {ownCriteria && (
          <Text style={[styles.locationSub, { color: textDim, marginBottom: isLaunch ? 14 : 28 }]}>
            {isLaunch
              ? `When a confirmed launch should be visible from ${loc.name} (close enough for that rocket, dark or twilight, and clear enough), you get a heads-up earlier that day or the evening before, and an alert about 45 minutes before liftoff.`
              : isStation
              ? `You get a notification 10 minutes before the ${alertLabel} passes over ${loc.name}, on nights when the sky is clear enough to see it.`
              : `You get a notification at dark on nights when the aurora may be visible from ${loc.name}.`}
          </Text>
        )}
        {isLaunch && (
          <Text style={[styles.locationSub, { color: textDim, marginBottom: 28 }]}>
            Launch times change often, sometimes in the last minutes. We check the schedule around the clock and send the latest we have. Nothing is sent during your quiet hours.
          </Text>
        )}
        {isLaunch && existing && (
          <Text style={[styles.locationSub, { color: nvAccent, marginBottom: 28 }]}>
            Launch alerts are on for this spot.
          </Text>
        )}
        {isLocation && (
          <Text style={[styles.locationSub, { color: textDim }]}>
            Get notified when the skies are clear enough to observe here.
          </Text>
        )}

        {/* Threshold picker */}
        {!ownCriteria && (
        <View style={[styles.card, { backgroundColor: cardBg, borderColor: cardBorder }]}>
          <Text style={[styles.cardLabel, { color: textPrimary }]}>Alert me on</Text>
          <View style={{ marginTop: 14 }}>
            <ThreshPreset value={threshold} onChange={setThreshold} accent={nvAccent} />
          </View>
        </View>
        )}

        {!isLaunch && (<>
        {/* Which nights */}
        <Text style={[styles.sectionLabel, { color: textFaint }]}>WHICH NIGHTS</Text>
        <View style={styles.pillRow}>
          {NIGHTS_OPTIONS.map((opt) => {
            const selected = nightsMode === opt.key;
            return (
              <TouchableOpacity
                key={opt.key}
                style={[styles.pill, { borderColor: cardBorder, backgroundColor: cardBg }, selected && { borderColor: nvAccent, backgroundColor: nightVision ? 'rgba(224,120,48,0.10)' : 'rgba(126,240,210,0.10)' }]}
                activeOpacity={0.8}
                onPress={() => setNightsMode(opt.key)}
              >
                <Text style={[styles.pillText, { color: textDim }, selected && { color: nvAccent }]}>{opt.key === 'any' && ownCriteria ? 'Any night' : opt.label}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {nightsMode === 'pick' && (
          <View style={styles.dayPickRow}>
            {loc.days.map((d, i) => {
              const selected = pickedDays.has(i);
              return (
                <TouchableOpacity
                  key={i}
                  style={[styles.dayChip, { borderColor: cardBorder, backgroundColor: cardBg }, selected && { borderColor: nvAccent, backgroundColor: nightVision ? 'rgba(224,120,48,0.10)' : 'rgba(126,240,210,0.10)' }]}
                  activeOpacity={0.8}
                  onPress={() => togglePickedDay(i)}
                >
                  <Text style={[styles.dayChipText, { color: textDim }, selected && { color: nvAccent }]}>
                    {i === 0 ? 'Now' : d.day}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        )}

        {/* When to ping me */}
        <Text style={[styles.sectionLabel, { color: textFaint }]}>WHEN TO PING ME</Text>
        <View style={[styles.segWrap, { backgroundColor: cardBg, borderColor: cardBorder }]}>
          {TIMING_OPTIONS.map((opt) => {
            const selected = timing === opt.key;
            return (
              <TouchableOpacity
                key={opt.key}
                style={[styles.segBtn, selected && { backgroundColor: nvAccent }]}
                activeOpacity={0.8}
                onPress={() => setTiming(opt.key)}
              >
                <Text style={[styles.segBtnText, { color: textDim }, selected && { color: '#04130f' }]}>
                  {opt.key === 'evening' && isStation ? '10 min before' : opt.key === 'evening' && isAurora ? 'At dark' : opt.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        </>)}

        {!pushEnabled && (
          <Text style={[styles.locationSub, { color: textPrimary, marginTop: 4, marginBottom: 16 }]}>
            Push notifications are off in Settings, so no alerts will arrive until you turn them back on.
          </Text>
        )}

        {isLaunch && existing ? (
          <TouchableOpacity
            style={[styles.setBtn, { backgroundColor: 'transparent', borderWidth: 1, borderColor: cardBorder }]}
            activeOpacity={0.85}
            onPress={handleRemoveLaunchAlert}
          >
            <Text style={[styles.setBtnText, { color: textPrimary }]}>Turn off launch alerts</Text>
          </TouchableOpacity>
        ) : (
        <TouchableOpacity
          style={[styles.setBtn, { backgroundColor: nvAccent }]}
          activeOpacity={0.85}
          onPress={handleSetAlert}
        >
          <Text style={styles.setBtnText}>Set alert</Text>
        </TouchableOpacity>
        )}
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
    paddingHorizontal: 18,
    paddingBottom: 14,
  },
  backBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, minWidth: 70 },
  backChev: { fontFamily: 'HankenGrotesk_400Regular', fontSize: 28, lineHeight: 32 },
  backLabel: { fontFamily: 'HankenGrotesk_500Medium', fontSize: 15 },
  navTitle: {
    flex: 1,
    fontFamily: 'SpaceGrotesk_600SemiBold',
    fontSize: 17,
    fontWeight: '600',
    color: '#fff',
    textAlign: 'center',
  },
  navRight: { minWidth: 70 },

  scroll: {
    paddingHorizontal: 18,
  },

  eyebrow: {
    fontFamily: 'SpaceGrotesk_600SemiBold',
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 1.5,
    color: '#7ef0d2',
    marginTop: 12,
  },
  objectName: {
    fontFamily: 'SpaceGrotesk_600SemiBold',
    fontSize: 32,
    fontWeight: '600',
    color: '#fff',
    letterSpacing: -0.4,
    marginTop: 4,
    marginBottom: 8,
  },
  locationSub: {
    fontFamily: 'HankenGrotesk_400Regular',
    fontSize: 14,
    color: 'rgba(255,255,255,0.55)',
    lineHeight: 20,
    marginBottom: 22,
  },

  card: {
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.10)',
    backgroundColor: 'rgba(255,255,255,0.04)',
    padding: 18,
    marginBottom: 28,
  },
  cardLabel: {
    fontFamily: 'HankenGrotesk_500Medium',
    fontSize: 15,
    color: '#fff',
  },

  sectionLabel: {
    fontFamily: 'HankenGrotesk_500Medium',
    fontSize: 11,
    letterSpacing: 1.1,
    textTransform: 'uppercase',
    color: 'rgba(255,255,255,0.4)',
    marginBottom: 12,
  },

  pillRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 24,
  },
  pill: {
    paddingVertical: 12,
    paddingHorizontal: 18,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    backgroundColor: 'rgba(255,255,255,0.05)',
  },
  pillSelected: {
    borderColor: '#7ef0d2',
    backgroundColor: 'rgba(126,240,210,0.10)',
  },
  pillText: {
    fontFamily: 'SpaceGrotesk_600SemiBold',
    fontSize: 14.5,
    fontWeight: '600',
    color: 'rgba(255,255,255,0.75)',
  },

  dayPickRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: -10,
    marginBottom: 24,
  },
  dayChip: {
    paddingVertical: 9,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.10)',
    backgroundColor: 'rgba(255,255,255,0.04)',
  },
  dayChipSelected: {
    borderColor: '#7ef0d2',
    backgroundColor: 'rgba(126,240,210,0.10)',
  },
  dayChipText: {
    fontFamily: 'HankenGrotesk_500Medium',
    fontSize: 13,
    color: 'rgba(255,255,255,0.6)',
  },

  segWrap: {
    flexDirection: 'row',
    gap: 6,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    borderRadius: 16,
    padding: 5,
    marginBottom: 32,
  },
  segBtn: {
    flex: 1,
    paddingVertical: 13,
    borderRadius: 12,
    alignItems: 'center',
  },
  segBtnText: {
    fontFamily: 'SpaceGrotesk_600SemiBold',
    fontSize: 14.5,
    fontWeight: '600',
    color: 'rgba(255,255,255,0.65)',
  },

  setBtn: {
    borderRadius: 999,
    backgroundColor: '#7ef0d2',
    paddingVertical: 17,
    alignItems: 'center',
  },
  setBtnText: {
    fontFamily: 'SpaceGrotesk_600SemiBold',
    fontSize: 16,
    fontWeight: '600',
    color: '#04130f',
  },
});
