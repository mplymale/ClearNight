import AsyncStorage from '@react-native-async-storage/async-storage';
import type { DayForecast, SkyObject } from '../data/mockForecast';

// Aurora outlook per spot, from NOAA SWPC's 3-day planetary Kp forecast
// (public domain, no key) and the spot's geomagnetic latitude.
//
// Rule of thumb used by NOAA's aurora dashboards: the oval's equatorward edge
// sits near geomagnetic latitude 66.5° − 2.05·Kp. North (south) of that line
// the aurora can be overhead; up to ~7° beyond it, it can show low on the
// poleward horizon, often clearer to a phone camera than to the eye. These
// are estimates, so the app says "likely" / "possible", never "will".

export type AuroraChance = 'likely' | 'possible' | 'unlikely';

export interface AuroraNight {
  night: number;
  /** Highest forecast Kp during that night's darkness. */
  maxKp: number;
  /** When that highest Kp bin starts. */
  peakMs: number;
  chance: AuroraChance;
  /** True if any part of the value came from NOAA's prediction, not observation. */
  predicted: boolean;
}

export interface AuroraOutlook {
  geomagLat: number;
  hemisphere: 'north' | 'south';
  /** Kp at which it becomes "possible" here (low on the horizon). */
  kpPossible: number;
  /** Kp at which it becomes "likely" here. */
  kpLikely: number;
  /** Only the nights NOAA's forecast reaches (about 3). */
  nights: AuroraNight[];
}

export interface KpPoint {
  ms: number;
  kp: number;
  predicted: boolean;
}

const URL = 'https://services.swpc.noaa.gov/products/noaa-planetary-k-index-forecast.json';
const CACHE_KEY = 'cn.kpForecast.v1';
const FRESH_MS = 60 * 60000; // NOAA updates this every few hours
const USABLE_MS = 12 * 3600000;
const BIN_MS = 3 * 3600000;

// Geomagnetic north pole (IGRF dipole, 2025): 80.8° N, 72.8° W.
const POLE_LAT = 80.8;
const POLE_LON = -72.8;
const RAD = Math.PI / 180;

export function geomagneticLatitude(lat: number, lon: number): number {
  const s = Math.sin(lat * RAD) * Math.sin(POLE_LAT * RAD)
    + Math.cos(lat * RAD) * Math.cos(POLE_LAT * RAD) * Math.cos((lon - POLE_LON) * RAD);
  return Math.asin(Math.max(-1, Math.min(1, s))) / RAD;
}

const ovalEdge = (kp: number) => 66.5 - 2.05 * kp;
// Tuned so Kp 9 (May 2024) reaches the US Southeast and Kp 8+ (Oct 2024)
// just reaches north Georgia, both of which were widely photographed.
const HORIZON_MARGIN = 7;

export function chanceAt(geomagLat: number, kp: number): AuroraChance {
  const g = Math.abs(geomagLat);
  if (g >= ovalEdge(kp)) return 'likely';
  if (g >= ovalEdge(kp) - HORIZON_MARGIN) return 'possible';
  return 'unlikely';
}

const roundKp = (kp: number) => Math.round(kp * 3) / 3;

/** Accepts NOAA's current object rows and its older array-of-arrays format. */
export function parseKpForecast(json: unknown): KpPoint[] {
  if (!Array.isArray(json)) return [];
  const rows = json as unknown[];
  const out: KpPoint[] = [];
  for (const row of rows) {
    let tag: unknown;
    let kp: unknown;
    let kind: unknown;
    if (Array.isArray(row)) {
      [tag, kp, kind] = row;
    } else if (row && typeof row === 'object') {
      const r = row as Record<string, unknown>;
      tag = r.time_tag; kp = r.kp; kind = r.observed;
    }
    const value = typeof kp === 'number' ? kp : parseFloat(String(kp));
    if (typeof tag !== 'string' || !Number.isFinite(value)) continue; // header row
    const ms = Date.parse(tag.endsWith('Z') ? tag : `${tag.replace(' ', 'T')}Z`);
    if (!Number.isFinite(ms)) continue;
    out.push({ ms, kp: value, predicted: kind === 'predicted' });
  }
  return out.sort((a, b) => a.ms - b.ms);
}

export function buildAuroraOutlook(lat: number, lon: number, days: DayForecast[], kp: KpPoint[]): AuroraOutlook | null {
  if (kp.length === 0) return null;
  const geomagLat = geomagneticLatitude(lat, lon);
  const g = Math.abs(geomagLat);
  const lastMs = kp[kp.length - 1].ms + BIN_MS;
  const nights: AuroraNight[] = [];
  days.forEach((d, night) => {
    if (!d.duskMs || !d.dawnMs || d.duskMs >= lastMs) return; // beyond the forecast
    const bins = kp.filter((p) => p.ms + BIN_MS > d.duskMs && p.ms < d.dawnMs);
    if (bins.length === 0) return;
    const top = bins.reduce((a, b) => (b.kp > a.kp ? b : a));
    nights.push({
      night,
      maxKp: roundKp(top.kp),
      peakMs: Math.max(top.ms, d.duskMs),
      chance: chanceAt(geomagLat, top.kp),
      predicted: bins.some((b) => b.predicted),
    });
  });
  const kpFor = (edgeLat: number) => Math.max(0, Math.ceil(((66.5 - edgeLat) / 2.05) * 3) / 3);
  return {
    geomagLat: Math.round(geomagLat * 10) / 10,
    hemisphere: lat >= 0 ? 'north' : 'south',
    kpPossible: kpFor(g + HORIZON_MARGIN),
    kpLikely: kpFor(g),
    nights,
  };
}

export function formatKp(kp: number): string {
  const whole = Math.floor(kp + 1e-6);
  const frac = kp - whole;
  if (frac > 0.5) return `${whole + 1}-`;
  if (frac > 0.1) return `${whole}+`;
  return String(whole);
}

function clock(ms: number): string {
  const d = new Date(ms);
  let h = d.getHours();
  const period = h < 12 ? 'am' : 'pm';
  h = h % 12;
  if (h === 0) h = 12;
  return `${h}:${String(d.getMinutes()).padStart(2, '0')}${period}`;
}

export function auroraDirection(outlook: AuroraOutlook): string {
  return outlook.hemisphere === 'north' ? 'N' : 'S';
}

/** "Possible low in the north · Kp 6 tonight · clouds 30%". */
export function auroraSummary(outlook: AuroraOutlook, n: AuroraNight, cloud?: number): string {
  const where = outlook.hemisphere === 'north' ? 'north' : 'south';
  const parts = [
    n.chance === 'likely' ? `Likely, look ${where}` : n.chance === 'possible' ? `Possible, low in the ${where}` : 'Unlikely from here',
    `Kp ${formatKp(n.maxKp)}`,
  ];
  if (cloud != null) parts.push(`clouds ${Math.round(cloud)}%`);
  return parts.join(' · ');
}

/** The quiet-night line: "Kp 2 tonight. From here it takes about Kp 7." */
export function auroraQuietLine(outlook: AuroraOutlook, tonight?: AuroraNight): string {
  const need = outlook.kpPossible > 9
    ? 'From here it takes a rare, extreme storm to show at all.'
    : `From here it takes about Kp ${formatKp(outlook.kpPossible)} to show low on the horizon.`;
  return tonight ? `Kp ${formatKp(tonight.maxKp)} tonight. ${need}` : need;
}

/** Tonight's aurora as a target row; only built when it's possible or likely. */
export function auroraToSkyObject(outlook: AuroraOutlook, n: AuroraNight, day: DayForecast): SkyObject {
  const dir = auroraDirection(outlook);
  const peakAlt = n.chance === 'likely' ? 40 : 10;
  return {
    name: 'Aurora',
    cat: 'Aurora',
    con: '',
    type: outlook.hemisphere === 'north' ? 'Northern lights' : 'Southern lights',
    mag: 0,
    size: '—',
    quality: n.chance === 'likely' ? 'Excellent' : 'Good',
    window: `${clock(day.duskMs)} – ${clock(day.dawnMs)}`,
    peakAlt,
    peakTime: clock(n.peakMs),
    transit: `${clock(n.peakMs)} ${dir}`,
    dirLabel: dir,
    dirDeg: dir === 'N' ? 0 : 180,
    altCurve: Array.from({ length: 9 }, (_, i) => ({ label: i === 0 || i === 8 ? dir : '', alt: peakAlt })),
    category: 'aurora',
  };
}

interface Cached { fetchedAt: number; points: KpPoint[] }
let inFlight: Promise<KpPoint[]> | null = null;

async function fetchFresh(): Promise<KpPoint[]> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);
  try {
    const res = await fetch(URL, { signal: controller.signal });
    if (!res.ok) throw new Error(`SWPC ${res.status}`);
    const points = parseKpForecast(await res.json());
    if (points.length === 0) throw new Error('Empty Kp forecast');
    await AsyncStorage.setItem(CACHE_KEY, JSON.stringify({ fetchedAt: Date.now(), points })).catch(() => {});
    return points;
  } finally {
    clearTimeout(timer);
  }
}

/** Kp forecast points, cached for an hour; [] when nothing usable is available. */
export async function getKpForecast(): Promise<KpPoint[]> {
  let cached: Cached | null = null;
  try {
    const raw = await AsyncStorage.getItem(CACHE_KEY);
    cached = raw ? (JSON.parse(raw) as Cached) : null;
  } catch {
    cached = null;
  }
  const age = cached ? Date.now() - cached.fetchedAt : Infinity;
  if (cached && age < FRESH_MS) return cached.points;
  if (!inFlight) inFlight = fetchFresh().finally(() => { inFlight = null; });
  try {
    return await inFlight;
  } catch {
    return cached && age < USABLE_MS ? cached.points : [];
  }
}
