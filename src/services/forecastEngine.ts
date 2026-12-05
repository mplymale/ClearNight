import { DayForecast, NightWindow, PrimeTarget, SkyObject } from '../data/mockForecast';
import { verdictFromScore } from '../constants/verdicts';
import { fetchCloudCover, cloudAt, humidityAt, windAt, tempAt, CloudSeries } from './openMeteo';
import { fetchSeeing, seeingAt, SeeingSeries } from './sevenTimer';
import { getNightBounds, getMoonIlluminationPct, getMoonPhaseName } from './moon';
import { computeScore, findBestWindow, HourPoint } from './scoreEngine';
import { formatClockShort, formatHourWord, formatWindowLabel, formatDuration } from './timeFormat';
import { computeTonightsSky } from './skyObjects';
import { STATIONS, StationPasses, bestPass, findPasses, isPassClear, stationToSkyObject } from './satellites';
import { getStationTles } from './stationTles';
import { AuroraOutlook, auroraToSkyObject, buildAuroraOutlook, getKpForecast } from './aurora';
import { LaunchView, getUpcomingLaunches, viewLaunches } from './launches';

const SEEING_WORD: Record<number, string> = { 5: 'Excellent', 4: 'Good', 3: 'Fair', 2: 'Poor', 1: 'Bad' };
const WEEKDAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTH = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const HOUR_CLOCK_LABELS = [21, 22, 23, 0, 1, 2, 3, 4, 5]; // 9p .. 5a, matches BottomSheet's HOURS

export interface RealForecastResult {
  days: DayForecast[];
  dusk: string; // tonight's dusk, for the arc's fixed end label
  dawn: string; // tonight's dawn
  prime: PrimeTarget;
  objects: SkyObject[];
  satellites: StationPasses[];
  aurora?: AuroraOutlook;
  launches: LaunchView[];
}

export async function buildRealForecast(lat: number, lon: number, bortle: number): Promise<RealForecastResult> {
  // Start the extras' fetches now so they run alongside the weather. Each
  // caches and shares one request, so the awaits below reuse these.
  void Promise.allSettled([getStationTles(), getUpcomingLaunches(), getKpForecast()]);
  const [cloud, seeing] = await Promise.all([fetchCloudCover(lat, lon), fetchSeeing(lat, lon)]);
  const utcOffsetSeconds = cloud.utcOffsetSeconds;

  // The location's current local calendar date, derived from its own offset
  // (not the device's) so "Tonight" means tonight where the spot actually is.
  const localNow = new Date(Date.now() + utcOffsetSeconds * 1000);
  const baseY = localNow.getUTCFullYear();
  const baseM = localNow.getUTCMonth();
  const baseD = localNow.getUTCDate();

  const days: DayForecast[] = [];
  let tonightDusk = '';
  let tonightDawn = '';
  let tonightDuskMs = 0;
  let tonightDawnMs = 0;

  for (let i = 0; i < 6; i++) {
    // Noon, local time at the spot, converted to an absolute UTC instant —
    // used purely to tell SunCalc which calendar day to compute.
    const localNoonAsUtc = Date.UTC(baseY, baseM, baseD + i, 12, 0, 0) - utcOffsetSeconds * 1000;
    const noonDate = new Date(localNoonAsUtc);

    const bounds = getNightBounds(noonDate, lat, lon);
    const moonPct = getMoonIlluminationPct(noonDate);
    const moonPhase = getMoonPhaseName(noonDate);
    const seeingApp = seeingAt(seeing, (bounds.duskUtcMs + bounds.dawnUtcMs) / 2);

    // Sample every hour across the dusk→dawn span for window-finding + the score
    const hourPoints: HourPoint[] = [];
    for (let t = bounds.duskUtcMs; t <= bounds.dawnUtcMs; t += 3600 * 1000) {
      const cloudPct = cloudAt(cloud, t);
      const score = computeScore(cloudPct, moonPct, seeingApp, bortle);
      hourPoints.push({ utcMs: t, cloudPct, score, humidity: humidityAt(cloud, t), wind: windAt(cloud, t), temp: tempAt(cloud, t) });
    }

    const avgCloud = hourPoints.length
      ? Math.round(hourPoints.reduce((s, h) => s + h.cloudPct, 0) / hourPoints.length)
      : 50;
    const avgHumidity = hourPoints.length
      ? Math.round(hourPoints.reduce((s, h) => s + (h.humidity ?? 0), 0) / hourPoints.length)
      : 60;
    const avgWindKmh = hourPoints.length
      ? Math.round(hourPoints.reduce((s, h) => s + (h.wind ?? 0), 0) / hourPoints.length)
      : 0;
    const avgTempF = hourPoints.length
      ? Math.round(hourPoints.reduce((s, h) => s + (h.temp ?? 50), 0) / hourPoints.length)
      : 50;
    const tempHighF = Math.round(cloud.tempHighByDay[i] ?? avgTempF);
    const tempLowF = Math.round(cloud.tempLowByDay[i] ?? avgTempF);
    const dayScore = computeScore(avgCloud, moonPct, seeingApp, bortle);

    const best = findBestWindow(hourPoints, bounds.astroNightStartUtcMs, bounds.astroNightEndUtcMs);
    let window: NightWindow | null = null;
    let clearBy = '—';
    let primeDark = '—';

    if (best) {
      const span = bounds.dawnUtcMs - bounds.duskUtcMs;
      window = {
        label: formatWindowLabel(best.startUtcMs, best.endUtcMs, utcOffsetSeconds),
        s: span > 0 ? Math.max(0, Math.min(1, (best.startUtcMs - bounds.duskUtcMs) / span)) : 0,
        e: span > 0 ? Math.max(0, Math.min(1, (best.endUtcMs - bounds.duskUtcMs) / span)) : 1,
      };
      clearBy = formatHourWord(best.startUtcMs, utcOffsetSeconds);
      primeDark = formatDuration(best.endUtcMs - best.startUtcMs);
    }

    // 9-point hourly array for the bottom-sheet bar chart (9p, 10, 11, 12, 1a, 2, 3, 4, 5)
    const eveningLocalY = baseY, eveningLocalM = baseM, eveningLocalD = baseD + i;
    const hourly = HOUR_CLOCK_LABELS.map((clockHour) => {
      // Hours 0-5 are past midnight, so they land on the next local day.
      const dayOffset = clockHour <= 5 ? 1 : 0;
      const targetLocalAsUtc =
        Date.UTC(eveningLocalY, eveningLocalM, eveningLocalD + dayOffset, clockHour, 0, 0) - utcOffsetSeconds * 1000;
      const cloudPct = cloudAt(cloud, targetLocalAsUtc);
      return Math.max(4, Math.min(99, Math.round(100 - cloudPct)));
    });

    const dateLabel = new Date(localNoonAsUtc + utcOffsetSeconds * 1000);
    const day: DayForecast = {
      day: i === 0 ? 'Tonight' : WEEKDAY[dateLabel.getUTCDay()],
      date: `${MONTH[dateLabel.getUTCMonth()]} ${dateLabel.getUTCDate()}`,
      score: dayScore,
      cloud: avgCloud,
      humidity: avgHumidity,
      precipProb: cloud.precipProbByDay[i] ?? 0,
      windKmh: avgWindKmh,
      tempF: avgTempF,
      tempHighF,
      tempLowF,
      moon: moonPct,
      seeingN: seeingApp,
      bortle,
      verdict: verdictFromScore(dayScore),
      seeingWord: SEEING_WORD[seeingApp] ?? 'Fair',
      moonPhase,
      window,
      clearBy,
      primeDark,
      hourly,
      duskMs: bounds.duskUtcMs,
      dawnMs: bounds.dawnUtcMs,
    };
    days.push(day);

    if (i === 0) {
      tonightDusk = formatClockShort(bounds.duskUtcMs, utcOffsetSeconds);
      tonightDawn = formatClockShort(bounds.dawnUtcMs, utcOffsetSeconds);
      tonightDuskMs = bounds.duskUtcMs;
      tonightDawnMs = bounds.dawnUtcMs;
    }
  }

  const sky = computeTonightsSky(lat, lon, bortle, tonightDuskMs, tonightDawnMs);

  // Space station passes over the same nights. Optional extra: if the orbital
  // data can't be fetched, the forecast still loads without them.
  const satellites = await computeStationPasses(lat, lon, days, cloud).catch(() => [] as StationPasses[]);
  const stationObjects: SkyObject[] = [];
  for (const station of satellites) {
    const tonightPass = bestPass(station.passes.filter((p) => p.night === 0 && isPassClear(p)));
    if (tonightPass) stationObjects.push(stationToSkyObject(station, tonightPass));
  }

  const { nightOf } = nightIndexer(days);
  const launches = viewLaunches(
    await getUpcomingLaunches().catch(() => []),
    lat, lon, nightOf,
    (ms) => cloudAt(cloud, ms),
  );

  const kp = await getKpForecast().catch(() => []);
  const aurora = buildAuroraOutlook(lat, lon, days, kp) ?? undefined;
  const auroraTonight = aurora?.nights.find((n) => n.night === 0);
  const auroraObjects: SkyObject[] = auroraTonight && auroraTonight.chance !== 'unlikely'
    ? [auroraToSkyObject(aurora!, auroraTonight, days[0])]
    : [];

  return {
    days, dusk: tonightDusk, dawn: tonightDawn, prime: sky.prime,
    objects: [...sky.objects, ...auroraObjects, ...stationObjects],
    satellites,
    aurora,
    launches,
  };
}

// Night i runs from 6 h before its dusk to 6 h after its dawn: about noon to
// noon, so anything that happens in twilight or darkness lands in exactly one
// night. -1 = outside the forecast nights.
function nightIndexer(days: DayForecast[]) {
  const SIX_H = 6 * 3600000;
  const spans = days.map((d) => ({ from: d.duskMs - SIX_H, to: d.dawnMs + SIX_H }));
  return { spans, nightOf: (ms: number) => spans.findIndex((s) => ms >= s.from && ms < s.to) };
}

async function computeStationPasses(lat: number, lon: number, days: DayForecast[], cloud: CloudSeries): Promise<StationPasses[]> {
  const tles = await getStationTles();
  if (tles.length === 0) return [];
  const { spans, nightOf } = nightIndexer(days);
  const from = Math.max(Date.now(), spans[0].from);
  const to = spans[spans.length - 1].to;
  if (!(to > from)) return [];
  return STATIONS.flatMap((def) => {
    const tle = tles.find((t) => t.norad === def.norad);
    if (!tle) return [];
    const passes = findPasses(def, tle, lat, lon, from, to, nightOf)
      .map((p) => ({ ...p, cloud: Math.round(cloudAt(cloud, p.peakMs)) }));
    return [{ name: def.name, full: def.full, passes }];
  });
}
