import AsyncStorage from '@react-native-async-storage/async-storage';
import SunCalc from 'suncalc';
import { haversineMiles } from './geo';

// Upcoming rocket launches from The Space Devs' Launch Library 2 (free, no
// key, 15 requests/hour per phone), and a simple rules table for "can you see
// it from here?": rocket size sets how far away the plume shows, the Sun at
// launch time sets whether it shows at all, and ClearNight's own cloud
// forecast says whether the sky will let you. Estimates, labeled as such.

/**
 * Label of the per-spot "alert me about launches I can see" alert. Unlike
 * every other alert it is sent by the server (the launch-alerts function),
 * because launch times move after the phone last looked. The same string is
 * in supabase/functions/launch-alerts/logic.ts; keep them equal.
 */
export const LAUNCH_ALERT_LABEL = 'Rocket launches';

export type SizeClass = 'heavy' | 'medium' | 'small';
export type Visibility = 'likely' | 'maybe' | 'no';

export interface Launch {
  id: string;
  /** Mission name, e.g. "Starlink Group 12-7". */
  mission: string;
  /** Rocket name, e.g. "Falcon 9". */
  rocket: string;
  size: SizeClass;
  netMs: number;
  /** True when the time is known to the minute or hour (vs. a day or month). */
  timeKnown: boolean;
  status: string; // "Go", "TBC", "TBD", ...
  padName: string;
  site: string; // "Cape Canaveral SFS, FL, USA"
  padLat: number;
  padLon: number;
}

export interface LaunchView extends Launch {
  miles: number;
  /** Compass direction from the spot to the pad. */
  look: string;
  visibility: Visibility;
  reason: string;
  /** Night index (0 = tonight) when the launch falls in a forecast night, else -1. */
  night: number;
  cloud?: number;
}

const URL = 'https://ll.thespacedevs.com/2.3.0/launches/upcoming/?limit=40&mode=normal&hide_recent_previous=true';
const CACHE_KEY = 'cn.launches.v1';
const FRESH_MS = 6 * 3600000;
const USABLE_MS = 48 * 3600000;

// Rough visibility radius per size class, miles. Starting guesses from
// sighting reports; tune with real reports.
export const RADIUS_MI: Record<SizeClass, number> = { heavy: 600, medium: 400, small: 150 };
const DAYLIGHT_RADIUS_MI = 50;

const HEAVY = [/starship/i, /super heavy/i, /falcon heavy/i, /\bsls\b/i, /space launch system/i, /new glenn/i, /long march 5/i, /long march 9/i, /angara a5/i];
const SMALL = [/electron/i, /firefly/i, /\balpha\b/i, /vega/i, /gravity/i, /hyperbola/i, /kinetica/i, /ceres/i, /jielong/i, /kuaizhou/i, /\bsslv\b/i, /\bspectrum\b/i, /themis/i, /\bvikram\b/i, /eris/i, /rfa one/i, /minotaur i\b/i, /pegasus/i];

export function sizeClassOf(rocketName: string, families: string[] = []): SizeClass {
  const text = [rocketName, ...families].join(' ');
  if (HEAVY.some((r) => r.test(text))) return 'heavy';
  if (SMALL.some((r) => r.test(text))) return 'small';
  return 'medium';
}

const COMPASS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
export function bearingCompass(lat1: number, lon1: number, lat2: number, lon2: number): string {
  const r = Math.PI / 180;
  const y = Math.sin((lon2 - lon1) * r) * Math.cos(lat2 * r);
  const x = Math.cos(lat1 * r) * Math.sin(lat2 * r) - Math.sin(lat1 * r) * Math.cos(lat2 * r) * Math.cos((lon2 - lon1) * r);
  const deg = ((Math.atan2(y, x) / r) + 360) % 360;
  return COMPASS[Math.round(deg / 45) % 8];
}

/** Keeps launches with a real date (not month/quarter/year placeholders). */
export function parseLaunches(json: unknown): Launch[] {
  const results = (json as { results?: unknown[] } | null)?.results;
  if (!Array.isArray(results)) return [];
  const out: Launch[] = [];
  for (const raw of results) {
    const r = raw as Record<string, any>;
    const precision: string = r?.net_precision?.name ?? '';
    const timeKnown = /second|minute|hour/i.test(precision);
    const dayKnown = timeKnown || /^day$/i.test(precision);
    if (!dayKnown) continue;
    const netMs = Date.parse(r?.net);
    const padLat = parseFloat(r?.pad?.latitude);
    const padLon = parseFloat(r?.pad?.longitude);
    if (!Number.isFinite(netMs) || !Number.isFinite(padLat) || !Number.isFinite(padLon)) continue;
    const config = r?.rocket?.configuration ?? {};
    const rocket: string = config.name ?? String(r?.name ?? '').split('|')[0].trim();
    const families: string[] = Array.isArray(config.families) ? config.families.map((f: any) => f?.name).filter(Boolean) : [];
    out.push({
      id: String(r.id),
      mission: r?.mission?.name ?? String(r?.name ?? '').split('|').slice(1).join('|').trim() ?? '',
      rocket,
      size: sizeClassOf(config.full_name ?? rocket, families),
      netMs,
      timeKnown,
      status: r?.status?.abbrev ?? '',
      padName: r?.pad?.name ?? '',
      site: r?.pad?.location?.name ?? '',
      padLat,
      padLon,
    });
  }
  return out.sort((a, b) => a.netMs - b.netMs);
}

/** The rules table. `cloud` is the spot's forecast cloud % at launch time, if known. */
export function judgeVisibility(l: Launch, miles: number, lat: number, lon: number, cloud?: number): { visibility: Visibility; reason: string } {
  const radius = RADIUS_MI[l.size];
  if (miles > radius) return { visibility: 'no', reason: 'too far' };
  if (!l.timeKnown) return { visibility: 'maybe', reason: 'launch time not set yet' };
  const sunAlt = (SunCalc.getPosition(new Date(l.netMs), lat, lon).altitude * 180) / Math.PI;
  const daylight = sunAlt > -4;
  if (daylight && miles > DAYLIGHT_RADIUS_MI) return { visibility: 'no', reason: 'daytime' };
  if (cloud != null && cloud > 70) return { visibility: 'no', reason: 'cloudy' };
  if (daylight) return { visibility: 'maybe', reason: 'daytime, but you\'re close' };
  const twilight = sunAlt > -18; // plume climbs into sunlight: the "jellyfish"
  if (miles > radius * 0.8) return { visibility: 'maybe', reason: 'low on the horizon' };
  if (cloud != null && cloud > 40) return { visibility: 'maybe', reason: 'partly cloudy' };
  return { visibility: 'likely', reason: twilight ? 'twilight: sunlit plume' : 'dark sky' };
}

export function viewLaunches(
  launches: Launch[],
  lat: number,
  lon: number,
  nightOf: (ms: number) => number,
  cloudAt?: (ms: number) => number | undefined,
): LaunchView[] {
  const now = Date.now();
  return launches
    .filter((l) => l.netMs > now - 30 * 60000)
    .map((l) => {
      const miles = haversineMiles(lat, lon, l.padLat, l.padLon);
      const night = nightOf(l.netMs);
      const cloud = night >= 0 && cloudAt ? cloudAt(l.netMs) : undefined;
      const { visibility, reason } = judgeVisibility(l, miles, lat, lon, cloud);
      return { ...l, miles, look: bearingCompass(lat, lon, l.padLat, l.padLon), visibility, reason, night, cloud };
    });
}

export const VISIBILITY_LABEL: Record<Visibility, string> = {
  likely: 'Likely visible',
  maybe: 'Maybe visible',
  no: 'Not visible',
};

interface Cached { fetchedAt: number; launches: Launch[] }
let inFlight: Promise<Launch[]> | null = null;

async function fetchFresh(): Promise<Launch[]> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  try {
    const res = await fetch(URL, { signal: controller.signal });
    if (!res.ok) throw new Error(`Launch Library ${res.status}`);
    const launches = parseLaunches(await res.json());
    await AsyncStorage.setItem(CACHE_KEY, JSON.stringify({ fetchedAt: Date.now(), launches })).catch(() => {});
    return launches;
  } finally {
    clearTimeout(timer);
  }
}

/** Upcoming launches, cached 6 hours (the free tier allows 15 calls an hour). */
export async function getUpcomingLaunches(): Promise<Launch[]> {
  let cached: Cached | null = null;
  try {
    const raw = await AsyncStorage.getItem(CACHE_KEY);
    cached = raw ? (JSON.parse(raw) as Cached) : null;
  } catch {
    cached = null;
  }
  const age = cached ? Date.now() - cached.fetchedAt : Infinity;
  if (cached && age < FRESH_MS) return cached.launches;
  if (!inFlight) inFlight = fetchFresh().finally(() => { inFlight = null; });
  try {
    return await inFlight;
  } catch {
    return cached && age < USABLE_MS ? cached.launches : [];
  }
}
