import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../../context/AuthContext';
import { track } from '../../services/analytics';
import { NV_ACCENT, NV_BORDER, NV_TEXT_DIM, useNightVision } from '../../context/NightVisionContext';
import { ForecastTabIcon, InterestsTabIcon, MapTabIcon, NightVisionIcon, TonightTabIcon } from './TabIcons';

// ClearNight's own tab bar (design option C): four places plus a separate
// round night vision toggle. Selected tab = accent icon on a short pill
// behind the icon only, accent label below; the others dimmed. In night
// vision the whole bar goes red and the toggle fills solid.

const ACCENT = '#7ef0d2';

const TABS: Record<string, { label: string; Icon: (p: { size?: number; color?: string }) => React.ReactElement }> = {
  index: { label: 'Forecast', Icon: ForecastTabIcon },
  tonight: { label: 'Tonight', Icon: TonightTabIcon },
  map: { label: 'Map', Icon: MapTabIcon },
  interests: { label: 'Interests', Icon: InterestsTabIcon },
};

export function TabBar({ state, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const { nightVision, setNightVision } = useNightVision();
  const { user } = useAuth();
  const accent = nightVision ? NV_ACCENT : ACCENT;
  const dim = nightVision ? NV_TEXT_DIM : 'rgba(255,255,255,0.5)';
  const pillBg = nightVision ? 'rgba(224,120,48,0.18)' : 'rgba(126,240,210,0.14)';

  return (
    <View
      style={[
        styles.bar,
        {
          paddingBottom: Math.max(insets.bottom, 10),
          backgroundColor: nightVision ? '#140200' : '#0a0c14',
          borderTopColor: nightVision ? NV_BORDER : 'rgba(255,255,255,0.08)',
        },
      ]}
    >
      {state.routes.map((route, i) => {
        const tab = TABS[route.name];
        if (!tab) return null;
        const focused = state.index === i;
        const color = focused ? accent : dim;
        const onPress = () => {
          const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
          if (!focused && !event.defaultPrevented) navigation.navigate(route.name, route.params);
        };
        return (
          <TouchableOpacity
            key={route.key}
            style={styles.tab}
            onPress={onPress}
            activeOpacity={0.7}
            accessibilityRole="tab"
            accessibilityState={{ selected: focused }}
            accessibilityLabel={tab.label}
          >
            <View style={[styles.pill, focused && { backgroundColor: pillBg }]}>
              <tab.Icon size={22} color={color} />
            </View>
            <Text style={[styles.label, { color }, focused && styles.labelOn]} numberOfLines={1}>{tab.label}</Text>
          </TouchableOpacity>
        );
      })}

      <TouchableOpacity
        style={[
          styles.nv,
          nightVision
            ? { backgroundColor: NV_ACCENT, borderColor: NV_ACCENT }
            : { borderColor: 'rgba(255,255,255,0.16)', backgroundColor: 'rgba(255,255,255,0.05)' },
        ]}
        onPress={() => {
          track('night_vision_toggled', user?.id ?? null, { on: !nightVision, source: 'tab_bar' });
          setNightVision(!nightVision);
        }}
        activeOpacity={0.8}
        accessibilityRole="switch"
        accessibilityState={{ checked: nightVision }}
        accessibilityLabel="Night vision"
        accessibilityHint="Turns the app red to protect your dark-adapted eyes"
      >
        <NightVisionIcon size={22} color={nightVision ? '#1a0500' : '#e07060'} />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 13,
    paddingHorizontal: 6,
  },
  tab: { flex: 1, alignItems: 'center', gap: 3, paddingVertical: 2 },
  pill: { width: 44, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  label: { fontFamily: 'HankenGrotesk_400Regular', fontSize: 11 },
  labelOn: { fontFamily: 'HankenGrotesk_500Medium' },
  nv: {
    width: 46,
    height: 46,
    borderRadius: 23,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 4,
    marginRight: 6,
  },
});
