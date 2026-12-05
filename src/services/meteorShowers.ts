import { METEOR_SHOWERS, MeteorShower } from '../data/skyCatalog';
import { getMoonIlluminationPct } from './moon';

// Peak-night info for a meteor shower target, computed at display time from
// today's date (not stored with the location, so it can't go stale when a spot
// hasn't been refreshed for a few days).

export interface MeteorInfo {
  shower: MeteorShower;
  /** Local midnight at the start of the peak night's calendar date. */
  peakNight: Date;
  /** Whole nights from tonight to the peak night: 0 = tonight, 1 = tomorrow, -1 = last night. */
  nightsToPeak: number;
  /** Moon illumination (%) late on the peak night. */
  moonPctAtPeak: number;
}

const DAY_MS = 86400000;

/** "Tonight" starts at local noon: before noon we're still in last night. */
function tonightDate(now: Date): Date {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (now.getHours() < 12) d.setDate(d.getDate() - 1);
  return d;
}

export function findShower(obj: { category?: string; cat?: string; name?: string }): MeteorShower | undefined {
  if (obj.category !== 'meteors') return undefined;
  return METEOR_SHOWERS.find((s) => s.name === obj.cat || `${s.name} meteors` === obj.name);
}

export function meteorInfo(obj: { category?: string; cat?: string; name?: string }, now: Date = new Date()): MeteorInfo | null {
  const shower = findShower(obj);
  if (!shower) return null;
  const tonight = tonightDate(now);
  // The peak nearest tonight: last year's, this year's or next year's
  // (handles windows that cross New Year, e.g. the Quadrantids).
  const y = tonight.getFullYear();
  const candidates = [y - 1, y, y + 1].map((yr) => new Date(yr, shower.peak.month - 1, shower.peak.day));
  const peakNight = candidates.reduce((best, c) =>
    Math.abs(c.getTime() - tonight.getTime()) < Math.abs(best.getTime() - tonight.getTime()) ? c : best);
  // Round, not floor: DST changes make some days 23 or 25 hours long.
  const nightsToPeak = Math.round((peakNight.getTime() - tonight.getTime()) / DAY_MS);
  const lateOnPeakNight = new Date(peakNight.getFullYear(), peakNight.getMonth(), peakNight.getDate(), 23, 30);
  return { shower, peakNight, nightsToPeak, moonPctAtPeak: getMoonIlluminationPct(lateOnPeakNight) };
}

export function peakPhrase(nightsToPeak: number): string {
  if (nightsToPeak > 1) return `Peak in ${nightsToPeak} nights`;
  if (nightsToPeak === 1) return 'Peak tomorrow night';
  if (nightsToPeak === 0) return 'Peak tonight';
  if (nightsToPeak === -1) return 'Peaked last night';
  return 'Past its peak';
}

/** One line for target rows: "Peak in 9 nights · up to 150/hr · Moon 40%". */
export function meteorSummary(info: MeteorInfo): string {
  const moon = info.moonPctAtPeak >= 60
    ? `bright Moon (${info.moonPctAtPeak}%)`
    : `Moon ${info.moonPctAtPeak}%`;
  return `${peakPhrase(info.nightsToPeak)} · up to ${info.shower.zhr}/hr · ${moon}`;
}

/** True when day `dayIndex` (0 = tonight) is the peak night or the night either side of it. */
export function isNearPeak(info: MeteorInfo, dayIndex: number): boolean {
  return Math.abs(info.nightsToPeak - dayIndex) <= 1;
}
