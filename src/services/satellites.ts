import * as sat from 'satellite.js';
import SunCalc from 'suncalc';
import type { SkyObject } from '../data/mockForecast';

// Visible passes of the bright crewed space stations over a spot, computed on
// the phone from public orbital elements (CelesTrak, no API key).
//
// "Visible" means all three at once: the station is at least MIN_ALT above
// the horizon, it is still in sunlight, and the observer's sky is dark
// (Sun at least 6° below the horizon). That is when a station shows as a
// bright moving star.

export interface StationDef {
  /** Target name shown in the app; also its stable key slug. */
  name: string;
  full: string;
  norad: number;
  /** Brightness at 1000 km range and half phase (estimate). */
  stdMag: number;
}

export const STATIONS: StationDef[] = [
  { name: 'ISS', full: 'International Space Station', norad: 25544, stdMag: -1.8 },
  { name: 'Tiangong', full: 'Tiangong space station', norad: 48274, stdMag: -0.8 },
];

export interface Tle {
  norad: number;
  line1: string;
  line2: string;
}

export interface SatPass {
  /** Which night (0 = tonight), matching Location.days. */
  night: number;
  startMs: number;
  endMs: number;
  peakMs: number;
  /** Highest altitude while visible, degrees. */
  maxAlt: number;
  startAz: number;
  peakAz: number;
  endAz: number;
  /** Estimated brightness at the visible peak (lower = brighter). */
  mag: number;
  /** Altitude (deg) at 9 evenly spaced moments from start to end, for the chart. */
  curve: number[];
  /** Forecast cloud cover (%) at the spot at the peak, when known. */
  cloud?: number;
}

export interface StationPasses {
  name: string;
  full: string;
  passes: SatPass[];
}

const MIN_ALT = 10; // degrees: lower than this is lost in haze and trees
export const MIN_PASS_PEAK = 20; // only list passes that climb at least this high
const SUN_DARK_ALT = -6; // degrees: civil twilight is over
const EARTH_RADIUS_KM = 6378.137;
const AU_KM = 149597870.7;
const COARSE_STEP_MS = 30000;
const FINE_STEP_MS = 2000;
const DEG = 180 / Math.PI;

export function isStationName(name: string): boolean {
  return STATIONS.some((s) => s.name === name);
}

/** Parse CelesTrak's 3-line TLE text, keeping the stations we track. */
export function parseTles(text: string): Tle[] {
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const out: Tle[] = [];
  for (let i = 0; i < lines.length; i++) {
    const l1 = lines[i];
    const l2 = lines[i + 1];
    if (!l1?.startsWith('1 ') || !l2?.startsWith('2 ')) continue;
    const norad = parseInt(l1.slice(2, 7), 10);
    if (STATIONS.some((s) => s.norad === norad)) out.push({ norad, line1: l1, line2: l2 });
    i++;
  }
  return out;
}

interface Sample {
  ms: number;
  alt: number;
  az: number;
  visible: boolean;
  rangeKm: number;
  phase: number; // Sun-satellite-observer angle, radians
}

function sample(satrec: sat.SatRec, gd: { latitude: number; longitude: number; height: number }, lat: number, lon: number, ms: number): Sample | null {
  const date = new Date(ms);
  const pv = sat.propagate(satrec, date);
  if (!pv || !pv.position || typeof pv.position === 'boolean') return null;
  const pos = pv.position as { x: number; y: number; z: number };
  const gmst = sat.gstime(date);
  const look = sat.ecfToLookAngles(gd, sat.eciToEcf(pos, gmst));
  const alt = look.elevation * DEG;
  const az = ((look.azimuth * DEG) % 360 + 360) % 360;
  if (alt < MIN_ALT) return { ms, alt, az, visible: false, rangeKm: look.rangeSat, phase: 0 };

  const sunAlt = SunCalc.getPosition(date, lat, lon).altitude * DEG;
  if (sunAlt > SUN_DARK_ALT) return { ms, alt, az, visible: false, rangeKm: look.rangeSat, phase: 0 };

  // Is the station in sunlight? Cylindrical Earth shadow, good to a few
  // seconds at the edge, which is plenty here.
  const jd = sat.jday(date);
  // satellite.js 6 returns rsun as [x, y, z] in AU despite its typings.
  const rsun = sat.sunPos(jd).rsun as unknown as number[] | { x: number; y: number; z: number };
  const r = Array.isArray(rsun) ? rsun : [rsun.x, rsun.y, rsun.z];
  const sun = { x: r[0] * AU_KM, y: r[1] * AU_KM, z: r[2] * AU_KM };
  if (![sun.x, sun.y, sun.z].every(Number.isFinite)) return null;
  const sunLen = Math.hypot(sun.x, sun.y, sun.z);
  const s = { x: sun.x / sunLen, y: sun.y / sunLen, z: sun.z / sunLen };
  const along = pos.x * s.x + pos.y * s.y + pos.z * s.z;
  const perp = Math.hypot(pos.x - along * s.x, pos.y - along * s.y, pos.z - along * s.z);
  const sunlit = along > 0 || perp > EARTH_RADIUS_KM;
  if (!sunlit) return { ms, alt, az, visible: false, rangeKm: look.rangeSat, phase: 0 };

  // Phase angle at the station, between the Sun and the observer.
  const obs = sat.ecfToEci(sat.geodeticToEcf(gd), gmst);
  const toObs = { x: obs.x - pos.x, y: obs.y - pos.y, z: obs.z - pos.z };
  const toSun = { x: sun.x - pos.x, y: sun.y - pos.y, z: sun.z - pos.z };
  const dot = toObs.x * toSun.x + toObs.y * toSun.y + toObs.z * toSun.z;
  const phase = Math.acos(Math.max(-1, Math.min(1, dot / (Math.hypot(toObs.x, toObs.y, toObs.z) * Math.hypot(toSun.x, toSun.y, toSun.z)))));
  return { ms, alt, az, visible: true, rangeKm: look.rangeSat, phase };
}

function magnitude(stdMag: number, rangeKm: number, phase: number): number {
  // Standard diffuse-sphere model: stdMag is defined at 1000 km and 90° phase.
  const f = Math.sin(phase) + (Math.PI - phase) * Math.cos(phase);
  return stdMag + 5 * Math.log10(rangeKm / 1000) - 2.5 * Math.log10(Math.max(f, 1e-3));
}

/**
 * Visible passes between fromMs and toMs, oldest first. `nightOf` maps a
 * pass's peak time to the app's night index.
 */
export function findPasses(
  def: StationDef,
  tle: Tle,
  lat: number,
  lon: number,
  fromMs: number,
  toMs: number,
  nightOf: (ms: number) => number,
): SatPass[] {
  let satrec: sat.SatRec;
  try {
    satrec = sat.twoline2satrec(tle.line1, tle.line2);
  } catch {
    return [];
  }
  const gd = { latitude: lat / DEG, longitude: lon / DEG, height: 0 };
  const passes: SatPass[] = [];
  let run: Sample[] = [];

  const finish = () => {
    if (run.length === 0) return;
    // Refine both edges to FINE_STEP_MS so the start time is right to the minute.
    let start = run[0];
    for (let t = run[0].ms - FINE_STEP_MS; t > run[0].ms - COARSE_STEP_MS; t -= FINE_STEP_MS) {
      const s2 = sample(satrec, gd, lat, lon, t);
      if (!s2?.visible) break;
      start = s2;
    }
    let end = run[run.length - 1];
    for (let t = end.ms + FINE_STEP_MS; t < run[run.length - 1].ms + COARSE_STEP_MS; t += FINE_STEP_MS) {
      const s2 = sample(satrec, gd, lat, lon, t);
      if (!s2?.visible) break;
      end = s2;
    }
    let peak = run.reduce((best, s) => (s.alt > best.alt ? s : best), run[0]);
    const coarsePeakMs = peak.ms;
    for (let t = coarsePeakMs - COARSE_STEP_MS; t <= coarsePeakMs + COARSE_STEP_MS; t += FINE_STEP_MS) {
      if (t < start.ms || t > end.ms) continue;
      const s2 = sample(satrec, gd, lat, lon, t);
      if (s2?.visible && s2.alt > peak.alt) peak = s2;
    }
    run = [];
    if (peak.alt < MIN_PASS_PEAK || end.ms - start.ms < 60000) return;
    const night = nightOf(peak.ms);
    if (night < 0) return;
    const curve: number[] = [];
    for (let k = 0; k < 9; k++) {
      const s2 = sample(satrec, gd, lat, lon, start.ms + ((end.ms - start.ms) * k) / 8);
      curve.push(Math.max(0, Math.round(s2?.alt ?? 0)));
    }
    passes.push({
      night,
      curve,
      startMs: start.ms,
      endMs: end.ms,
      peakMs: peak.ms,
      maxAlt: Math.round(peak.alt),
      startAz: start.az,
      peakAz: peak.az,
      endAz: end.az,
      mag: Math.round(magnitude(def.stdMag, peak.rangeKm, peak.phase) * 10) / 10,
    });
  };

  let t = fromMs;
  while (t <= toMs) {
    const s = sample(satrec, gd, lat, lon, t);
    if (!s) {
      finish();
      break; // decayed or bad elements
    }
    if (s.visible) {
      run.push(s);
      t += COARSE_STEP_MS;
    } else {
      finish();
      // Far below the horizon: it can't rise for a few minutes, skip ahead.
      t += s.alt < -25 ? 5 * 60000 : s.alt < -8 ? 2 * 60000 : COARSE_STEP_MS;
    }
  }
  finish();
  return passes;
}

const COMPASS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
export function compass(az: number): string {
  return COMPASS[Math.round((((az % 360) + 360) % 360) / 45) % 8];
}

/** "Very bright" etc. for a station's estimated magnitude. */
export function brightnessWord(mag: number): string {
  if (mag <= -3) return 'Very bright';
  if (mag <= -1.5) return 'Bright';
  if (mag <= 0) return 'Easy to see';
  return 'Faint';
}

/** "6:12pm", device-local, matching the rest of the targets list. */
export function clock(ms: number): string {
  const d = new Date(ms);
  let h = d.getHours();
  const period = h < 12 ? 'am' : 'pm';
  h = h % 12;
  if (h === 0) h = 12;
  return `${h}:${String(d.getMinutes()).padStart(2, '0')}${period}`;
}

export function passWindowLabel(p: SatPass): string {
  return `${clock(p.startMs)} – ${clock(p.endMs)}`;
}

/** Clouds above this at the pass time make it not worth listing as "up". */
export const MAX_PASS_CLOUD = 60;

export function isPassClear(p: SatPass): boolean {
  return p.cloud == null || p.cloud <= MAX_PASS_CLOUD;
}

/** The pass to feature for a night: the brightest one, ties to the higher. */
export function bestPass(passes: SatPass[]): SatPass | undefined {
  return passes.reduce<SatPass | undefined>((best, p) =>
    !best || p.mag < best.mag || (p.mag === best.mag && p.maxAlt > best.maxAlt) ? p : best, undefined);
}

/** A station's best pass tonight, shaped like any other target row. */
export function stationToSkyObject(station: StationPasses, pass: SatPass): SkyObject {
  const quality: SkyObject['quality'] = pass.mag <= -2 && pass.maxAlt >= 40 ? 'Excellent' : pass.mag <= 0 ? 'Good' : 'Mediocre';
  const curve = pass.curve.map((alt) => ({ label: '', alt }));
  if (curve.length) {
    curve[0].label = compass(pass.startAz);
    curve[curve.length - 1].label = compass(pass.endAz);
  }
  return {
    name: station.name,
    cat: station.name,
    con: '',
    type: 'Space station',
    mag: pass.mag,
    size: '—',
    quality,
    window: passWindowLabel(pass),
    peakAlt: pass.maxAlt,
    peakTime: clock(pass.peakMs),
    transit: `${clock(pass.peakMs)} ${compass(pass.peakAz)}`,
    dirLabel: `${compass(pass.startAz)} → ${compass(pass.endAz)}`,
    dirDeg: pass.peakAz,
    altCurve: curve,
    category: 'satellites',
  };
}

/** Row subtitle: "Very bright · SW → NE · 6 min · clouds 20%". */
export function passSummary(p: SatPass): string {
  const mins = Math.max(1, Math.round((p.endMs - p.startMs) / 60000));
  const parts = [brightnessWord(p.mag), `${compass(p.startAz)} → ${compass(p.endAz)}`, `${mins} min`];
  if (p.cloud != null) parts.push(`clouds ${Math.round(p.cloud)}%`);
  return parts.join(' · ');
}
