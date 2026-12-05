import { meteorInfo, meteorSummary } from '../../services/meteorShowers';
import { bestPass, isPassClear, passSummary } from '../../services/satellites';
import React, { useEffect } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { router } from 'expo-router';
import Svg, { Circle, Path, Text as SvgText } from 'react-native-svg';
import { Verdict } from '../../constants/verdicts';
import { DayForecast, Location } from '../../data/mockForecast';
import { useNightVision, NV_ACCENT, NV_ACCENT_SOFT, NV_BORDER, NV_CARD, NV_TEXT, NV_TEXT_DIM, NV_TEXT_FAINT } from '../../context/NightVisionContext';
import { useFavorites, favoritedObjectIndices } from '../../context/FavoritesContext';
import { targetKey } from '../../services/targetKeys';
import { useInterests } from '../../context/InterestsContext';
import { usePreferences, applyTimeFormat } from '../../context/PreferencesContext';
import { CloudIcon } from '../common/CloudIcon';

// Parse a time string like "9:10p", "4:39a", "10:10pm" into a Date today,
// pushing AM times (dawn/window-ends) to tomorrow if they fall before a PM anchor.
function parseTimeToday(t: string, pushPastMidnight = false): Date | null {
  const m = t.trim().match(/^(\d+):(\d+)\s*(am?|pm?)$/i);
  if (!m) return null;
  let h = Number(m[1]);
  const min = Number(m[2]);
  const isPm = /^p/i.test(m[3]);
  if (isPm && h !== 12) h += 12;
  if (!isPm && h === 12) h = 0;
  const d = new Date();
  d.setSeconds(0, 0);
  d.setHours(h, min);
  if (pushPastMidnight) d.setTime(d.getTime() + 86400000);
  return d;
}

// Returns a short uppercase eyebrow label describing current visibility status.
function visibilityLabel(window: string, dusk: string, dawn: string): string {
  const parts = window.split('–').map((s) => s.trim());
  if (parts.length < 2) return 'TONIGHT';

  const startRaw = parseTimeToday(parts[0]);
  const endRaw = parseTimeToday(parts[1]);
  if (!startRaw || !endRaw) return 'TONIGHT';

  const start = startRaw;
  // End times in the AM are the next calendar day (window spans midnight).
  const end = endRaw.getTime() <= startRaw.getTime()
    ? new Date(endRaw.getTime() + 86400000)
    : endRaw;

  // Dawn is always an AM time the next calendar day relative to dusk.
  const dawnDate = parseTimeToday(dawn, true);
  // Dusk is tonight (PM).
  const duskDate = parseTimeToday(dusk);

  const now = Date.now();
  const startMs = start.getTime();
  const endMs = end.getTime();
  const ONE_HOUR = 3600000;

  // Between dawn and dusk = daytime; window data refers to tonight's upcoming session.
  const isDaytime = dawnDate && duskDate
    ? now >= dawnDate.getTime() && now < duskDate.getTime()
    : false;

  if (now >= startMs && now <= endMs) {
    if (endMs - now < ONE_HOUR) {
      const minLeft = Math.round((endMs - now) / 60000);
      return `CLOSES IN ${minLeft}m`;
    }
    return 'VISIBLE NOW';
  }
  if (now < startMs || isDaytime) {
    if (!isDaytime && startMs - now < ONE_HOUR) {
      const minUntil = Math.round((startMs - now) / 60000);
      return `RISES IN ${minUntil}m`;
    }
    return `RISES ${parts[0].toUpperCase()}`;
  }
  return 'PAST WINDOW';
}

function Compass({ deg, accent }: { deg: number; accent: string }) {
  return (
    <Svg viewBox="0 0 64 64" width={60} height={60} fill="none">
      <Circle cx={32} cy={32} r={27} stroke="rgba(255,255,255,0.16)" fill="rgba(255,255,255,0.04)" />
      {/* N label */}
      <SvgText
        x={32} y={13}
        textAnchor="middle"
        fontSize={9}
        fontWeight="600"
        fill="rgba(255,255,255,0.5)"
      >N</SvgText>
      {/* S label */}
      <SvgText
        x={32} y={55}
        textAnchor="middle"
        fontSize={9}
        fontWeight="600"
        fill="rgba(255,255,255,0.4)"
      >S</SvgText>
      {/* Needle — kept short so its tip clears the N/S labels at any rotation */}
      <Path
        d="M32 18 L36 35 L32 30 L28 35 Z"
        fill={accent}
        transform={`rotate(${deg} 32 32)`}
      />
      <Circle cx={32} cy={32} r={2.4} fill={accent} />
    </Svg>
  );
}

interface TargetDisplay {
  name: string;
  sub: string;
  visible: string;
  dir: string;
  dirDeg: number;
}

interface TargetCardProps {
  eyebrow: string;
  display: TargetDisplay;
  accent: string;
  cardBorder: string;
  cardBg: string;
  clouded: boolean;
  cloudPct: number;
  onPress: () => void;
}

// Single object/prime-target card — reused for both the no-favorites
// fallback and each row in the favorited list below.
function TargetCard({ eyebrow, display, accent, cardBorder, cardBg, clouded, cloudPct, onPress }: TargetCardProps) {
  const { use24h } = usePreferences();
  const { nightVision } = useNightVision();
  const fmt = (s: string) => applyTimeFormat(s, use24h);
  const textPrimary = nightVision ? NV_TEXT : '#fff';
  const textDim = nightVision ? NV_TEXT_DIM : 'rgba(255,255,255,0.6)';
  const textMeta = nightVision ? NV_TEXT_DIM : 'rgba(255,255,255,0.72)';
  const textDir = nightVision ? NV_TEXT_FAINT : 'rgba(255,255,255,0.7)';
  return (
    <TouchableOpacity
      style={[styles.card, { borderColor: cardBorder, backgroundColor: cardBg }]}
      activeOpacity={0.8}
      onPress={onPress}
    >
      {clouded ? (
        <View style={styles.main}>
          <Text style={[styles.eyebrow, { color: accent }]}>{eyebrow}</Text>
          <Text style={[styles.name, { color: textPrimary }]}>{display.name}</Text>
          <Text style={[styles.sub, { color: textDim }]}>{display.sub}</Text>
          <View style={styles.metaRow}>
            <CloudIcon size={12} color={nightVision ? NV_TEXT_FAINT : 'rgba(255,255,255,0.45)'} />
            <Text style={[styles.meta, { color: nightVision ? NV_TEXT_FAINT : 'rgba(255,255,255,0.45)' }]}>
              Clouded out · {cloudPct}% cloud
            </Text>
          </View>
        </View>
      ) : (
        <>
          <View style={styles.main}>
            <Text style={[styles.eyebrow, { color: accent }]}>{eyebrow}</Text>
            <Text style={[styles.name, { color: textPrimary }]}>{display.name}</Text>
            <Text style={[styles.sub, { color: textDim }]}>{display.sub}</Text>
            <Text style={[styles.meta, { color: textMeta }]}>
              Visible{' '}
              <Text style={[styles.metaBold, { color: textPrimary }]}>{fmt(display.visible)}</Text>
            </Text>
          </View>
          <View style={styles.compass}>
            <Compass deg={display.dirDeg} accent={accent} />
            <Text style={[styles.dir, { color: textDir }]}>{display.dir.split(' ')[0]}</Text>
          </View>
        </>
      )}
    </TouchableOpacity>
  );
}

function BrowseLink({ accent, locIndex }: { accent: string; locIndex: number }) {
  return (
    <TouchableOpacity
      style={styles.browseLink}
      activeOpacity={0.7}
      onPress={() => router.navigate('/tonight')}
    >
      <Text style={[styles.browseLinkText, { color: accent }]}>+ Tonight's Targets</Text>
    </TouchableOpacity>
  );
}

interface Props {
  loc: Location;
  day: DayForecast;
  verdict: Verdict;
  locIndex: number;
  freeMode?: boolean;
}

// Shows every object favorited (starred) for this location — as many as the
// user has picked, each as its own card, stacked in the page's existing
// ScrollView so it naturally scrolls if there are more than fit on screen.
// Falls back to the location's single default prime target when nothing's
// been starred yet.
export function FeaturedTargets({ loc, day, verdict: v, locIndex, freeMode }: Props) {
  const { nightVision } = useNightVision();
  const { favorites, hydrated, addFavorite } = useFavorites();
  const { interests } = useInterests();
  const accent = nightVision ? NV_ACCENT : v.accent;
  const cardBorder = nightVision ? NV_BORDER : (day.verdict === 'poor' ? 'rgba(255,255,255,0.1)' : v.accentSoft);
  const cardBg = nightVision ? NV_CARD : 'rgba(255,255,255,0.055)';
  const clouded = day.verdict === 'poor';

  // Free users always see just the prime target — no favorites, no sky objects
  if (freeMode) {
    const display = {
      name: loc.prime.name,
      sub: loc.prime.sub,
      visible: loc.prime.visible,
      dir: loc.prime.dir,
      dirDeg: loc.prime.dirDeg,
    };
    return (
      <View style={styles.list}>
        <TargetCard
          eyebrow={visibilityLabel(display.visible, loc.dusk, loc.dawn)}
          display={display}
          accent={accent}
          cardBorder={cardBorder}
          cardBg={cardBg}
          clouded={clouded}
          cloudPct={day.cloud}
          onPress={() => router.push({ pathname: '/object-detail', params: { locIndex: String(locIndex), type: 'prime' } })}
        />
      </View>
    );
  }

  const favIndices = favoritedObjectIndices(favorites, locIndex, loc);
  const primeFavorited = favorites.has(`${locIndex}-prime-prime`);

  const coreIsUp = loc.prime.sub === 'Sagittarius · Galactic center';
  const objectsLoaded = loc.objects.length > 0 && loc.objects.some(o => o.category !== undefined);

  const interestObjects = objectsLoaded ? loc.objects.filter((o) => {
    if (!interests.deep && o.category === 'deep') return false;
    if (!interests.planets && o.category === 'planets') return false;
    if (!interests.meteors && o.category === 'meteors') return false;
    if (!interests.aurora && o.category === 'aurora') return false;
    if (!interests.space && (o.category === 'satellites' || o.category === 'launches')) return false;
    return o.quality === 'Excellent' || o.quality === 'Good';
  }) : [];

  const shownCategories = new Set(interestObjects.map(o => o.category));
  const showMilky = interests.milky && coreIsUp;
  const hasInterests = interests.milky || interests.deep || interests.planets || interests.meteors || interests.aurora || interests.space;

  // Auto-star interest-matched objects the first time (when favorites are empty after hydration).
  // After that, the home page shows whatever is starred; user unstars to remove.
  // With no interests picked at all, the card below falls back to showing the
  // prime target — so it needs to be starred too, or it won't carry over to
  // Tonight's Targets even though it's what's actually displayed here.
  useEffect(() => {
    if (!hydrated) return;
    if (favIndices.length > 0 || primeFavorited) return;
    if (showMilky || !hasInterests) addFavorite(`${locIndex}-prime-prime`);
    interestObjects.forEach((obj) => {
      addFavorite(targetKey(locIndex, 'object', obj));
    });
  }, [hydrated, locIndex, objectsLoaded]);

  const emptyNotes: string[] = [];
  if (interests.milky && !coreIsUp) emptyNotes.push("Milky Way core isn't visible from here tonight.");
  if (interests.deep && !shownCategories.has('deep')) emptyNotes.push('No deep-sky targets cleared the horizon tonight.');
  if (interests.planets && !shownCategories.has('planets')) emptyNotes.push('No planets visible from here tonight.');
  if (interests.meteors && !shownCategories.has('meteors')) emptyNotes.push('No active meteor showers in your area tonight.');

  const noteColor = nightVision ? NV_TEXT_FAINT : 'rgba(255,255,255,0.4)';
  const EmptyNotes = emptyNotes.length > 0 ? (
    <View style={styles.notesWrap}>
      {emptyNotes.map((note) => (
        <Text key={note} style={[styles.noteText, { color: noteColor }]}>{note}</Text>
      ))}
    </View>
  ) : null;

  // Nothing starred yet — show objects matching interests, or prime as fallback.
  if (favIndices.length === 0 && !primeFavorited) {
    // Objects loaded but nothing matches interests — show empty notes only
    if (hasInterests && objectsLoaded && !showMilky && interestObjects.length === 0) {
      return (
        <View style={styles.list}>
          {EmptyNotes}
          <BrowseLink accent={accent} locIndex={locIndex} />
        </View>
      );
    }

    if (hasInterests && (showMilky || interestObjects.length > 0)) {
      return (
        <View style={styles.list}>
          {showMilky && (
            <TargetCard
              eyebrow={visibilityLabel(loc.prime.visible, loc.dusk, loc.dawn)}
              display={{ name: loc.prime.name, sub: loc.prime.sub, visible: loc.prime.visible, dir: loc.prime.dir, dirDeg: loc.prime.dirDeg }}
              accent={accent} cardBorder={cardBorder} cardBg={cardBg} clouded={clouded} cloudPct={day.cloud}
              onPress={() => router.push({ pathname: '/object-detail', params: { locIndex: String(locIndex), type: 'prime' } })}
            />
          )}
          {interestObjects.map((obj, i) => {
            const objIndex = loc.objects.indexOf(obj);
            return (
              <TargetCard
                key={i}
                eyebrow={visibilityLabel(obj.window, loc.dusk, loc.dawn)}
                display={{ name: obj.name, sub: obj.cat ?? '', visible: obj.window, dir: obj.dirLabel, dirDeg: obj.dirDeg }}
                accent={accent} cardBorder={cardBorder} cardBg={cardBg} clouded={clouded} cloudPct={day.cloud}
                onPress={() => router.push({ pathname: '/object-detail', params: { locIndex: String(locIndex), type: 'object', objIndex: String(objIndex) } })}
              />
            );
          })}
          {EmptyNotes}
          <BrowseLink accent={accent} locIndex={locIndex} />
        </View>
      );
    }

    return (
      <View style={styles.list}>
        <TargetCard
          eyebrow={visibilityLabel(loc.prime.visible, loc.dusk, loc.dawn)}
          display={{ name: loc.prime.name, sub: loc.prime.sub, visible: loc.prime.visible, dir: loc.prime.dir, dirDeg: loc.prime.dirDeg }}
          accent={accent} cardBorder={cardBorder} cardBg={cardBg} clouded={clouded} cloudPct={day.cloud}
          onPress={() => router.push({ pathname: '/object-detail', params: { locIndex: String(locIndex), type: 'prime' } })}
        />
        {EmptyNotes}
        <BrowseLink accent={accent} locIndex={locIndex} />
      </View>
    );
  }

  return (
    <View style={styles.list}>
      {primeFavorited && (
        <TargetCard
          eyebrow={visibilityLabel(loc.prime.visible, loc.dusk, loc.dawn)}
          display={{
            name: loc.prime.name,
            sub: loc.prime.sub,
            visible: loc.prime.visible,
            dir: loc.prime.dir,
            dirDeg: loc.prime.dirDeg,
          }}
          accent={accent}
          cardBorder={cardBorder}
          cardBg={cardBg}
          clouded={clouded}
          cloudPct={day.cloud}
          onPress={() => router.push({ pathname: '/object-detail', params: { locIndex: String(locIndex), type: 'prime' } })}
        />
      )}
      {favIndices.map((objIndex) => {
        const obj = loc.objects[objIndex];
        if (!obj) return null;
        const display = {
          name: obj.name,
          // Showers and stations show what matters for them (peak / pass) here too.
          sub: (() => {
            const shower = meteorInfo(obj);
            if (shower) return meteorSummary(shower);
            if (obj.category === 'satellites') {
              const pass = bestPass((loc.satellites?.find((st) => st.name === obj.name)?.passes ?? []).filter((p) => p.night === 0 && isPassClear(p)));
              if (pass) return passSummary(pass);
            }
            return [obj.type, obj.con].filter(Boolean).join(' · ');
          })(),
          visible: obj.window,
          dir: obj.dirLabel,
          dirDeg: obj.dirDeg,
        };
        return (
          <TargetCard
            key={objIndex}
            eyebrow={visibilityLabel(display.visible, loc.dusk, loc.dawn)}
            display={display}
            accent={accent}
            cardBorder={cardBorder}
            cardBg={cardBg}
            clouded={clouded}
            cloudPct={day.cloud}
            onPress={() => router.push({ pathname: '/object-detail', params: { locIndex: String(locIndex), type: 'object', objIndex: String(objIndex) } })}
          />
        );
      })}
      {EmptyNotes}
      <BrowseLink accent={accent} locIndex={locIndex} />
    </View>
  );
}

const styles = StyleSheet.create({
  list: {
    gap: 12,
    marginTop: 20,
  },
  browseLink: {
    alignSelf: 'center',
    paddingVertical: 6,
    paddingHorizontal: 12,
  },
  browseLinkText: {
    fontFamily: 'HankenGrotesk_500Medium',
    fontSize: 13,
    fontWeight: '500',
  },
  notesWrap: {
    gap: 6,
    marginHorizontal: 18,
    paddingHorizontal: 4,
  },
  noteText: {
    fontFamily: 'HankenGrotesk_400Regular',
    fontSize: 12.5,
    color: 'rgba(255,255,255,0.4)',
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginHorizontal: 18,
    padding: 15,
    paddingHorizontal: 18,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.055)',
    borderWidth: 1,
  },
  main: {
    flex: 1,
    gap: 1,
  },
  eyebrow: {
    fontFamily: 'SpaceGrotesk_600SemiBold',
    fontSize: 10,
    fontWeight: '600',
    letterSpacing: 1.4,
    color: 'rgba(255,255,255,0.5)',
  },
  name: {
    fontFamily: 'SpaceGrotesk_600SemiBold',
    fontSize: 24,
    fontWeight: '600',
    letterSpacing: -0.3,
    color: '#fff',
    marginTop: 3,
  },
  sub: {
    fontFamily: 'HankenGrotesk_400Regular',
    fontSize: 12,
    color: 'rgba(255,255,255,0.6)',
  },
  meta: {
    fontFamily: 'HankenGrotesk_400Regular',
    fontSize: 12,
    color: 'rgba(255,255,255,0.72)',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 6,
  },
  metaBold: {
    fontFamily: 'HankenGrotesk_600SemiBold',
    fontWeight: '600',
    color: '#fff',
  },
  compass: {
    alignItems: 'center',
    gap: 3,
    flexShrink: 0,
  },
  dir: {
    fontFamily: 'SpaceGrotesk_600SemiBold',
    fontSize: 11,
    fontWeight: '600',
    color: 'rgba(255,255,255,0.7)',
    letterSpacing: 0.4,
  },
});
