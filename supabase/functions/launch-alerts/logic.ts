// Pure decision logic for launch alerts: no network, no database, no Deno
// APIs, so it can be run and tested on its own. index.ts does the I/O.
//
// The visibility rules mirror src/services/launches.ts in the app on purpose:
// an alert must never disagree with what the Tonight screen says.

export type SizeClass = 'heavy' | 'medium' | 'small';
export type Visibility = 'likely' | 'maybe' | 'no';
export type Kind = 'heads_up' | 'final';

export interface Launch {
  id: string;
  mission: string;
  rocket: string;
  size: SizeClass;
  netMs: number;
  /** How exact the published T-0 is. Day-or-vaguer launches are dropped. */
  precision: 'minute' | 'hour';
  status: string; // "Go", "TBC", "TBD", ...
  site: string;
  padLat: number;
  padLon: number;
}

export const LAUNCH_ALERT_LABEL = 'Rocket launches';
export const LAUNCH_ALERT_KEY = /^alert-(\d+)-object-Rocket_launches$/;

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

/** Launch Library 2 response -> launches whose time is known to the hour or better. */
export function parseLaunches(json: unknown): Launch[] {
  const results = (json as { results?: unknown[] } | null)?.results;
  if (!Array.isArray(results)) return [];
  const out: Launch[] = [];
  for (const raw of results) {
    // deno-lint-ignore no-explicit-any
    const r = raw as Record<string, any>;
    const p: string = r?.net_precision?.name ?? '';
    const precision = /second|minute/i.test(p) ? 'minute' : /hour/i.test(p) ? 'hour' : null;
    if (!precision) continue;
    const netMs = Date.parse(r?.net);
    const padLat = parseFloat(r?.pad?.latitude);
    const padLon = parseFloat(r?.pad?.longitude);
    if (!Number.isFinite(netMs) || !Number.isFinite(padLat) || !Number.isFinite(padLon)) continue;
    const config = r?.rocket?.configuration ?? {};
    const rocket: string = config.name ?? String(r?.name ?? '').split('|')[0].trim();
    // deno-lint-ignore no-explicit-any
    const families: string[] = Array.isArray(config.families) ? config.families.map((f: any) => f?.name).filter(Boolean) : [];
    out.push({
      id: String(r.id),
      mission: r?.mission?.name ?? '',
      rocket,
      size: sizeClassOf(config.full_name ?? rocket, families),
      netMs,
      precision,
      status: r?.status?.abbrev ?? '',
      site: r?.pad?.location?.name ?? '',
      padLat,
      padLon,
    });
  }
  return out.sort((a, b) => a.netMs - b.netMs);
}

export function haversineMiles(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const r = Math.PI / 180;
  const dLat = (lat2 - lat1) * r;
  const dLon = (lon2 - lon1) * r;
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * r) * Math.cos(lat2 * r) * Math.sin(dLon / 2) ** 2;
  return 3958.8 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

const COMPASS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
export function bearingCompass(lat1: number, lon1: number, lat2: number, lon2: number): string {
  const r = Math.PI / 180;
  const y = Math.sin((lon2 - lon1) * r) * Math.cos(lat2 * r);
  const x = Math.cos(lat1 * r) * Math.sin(lat2 * r) - Math.sin(lat1 * r) * Math.cos(lat2 * r) * Math.cos((lon2 - lon1) * r);
  const deg = ((Math.atan2(y, x) / r) + 360) % 360;
  return COMPASS[Math.round(deg / 45) % 8];
}

/** Same rules table as the app. `sunAltDeg` is the Sun's altitude at the spot at T-0. */
export function judge(l: Launch, miles: number, sunAltDeg: number, cloud?: number): { visibility: Visibility; reason: string } {
  const radius = RADIUS_MI[l.size];
  if (miles > radius) return { visibility: 'no', reason: 'too far' };
  const daylight = sunAltDeg > -4;
  if (daylight && miles > DAYLIGHT_RADIUS_MI) return { visibility: 'no', reason: 'daytime' };
  if (cloud != null && cloud > 70) return { visibility: 'no', reason: 'cloudy' };
  if (daylight) return { visibility: 'maybe', reason: 'daytime, but you\'re close' };
  const twilight = sunAltDeg > -18;
  if (miles > radius * 0.8) return { visibility: 'maybe', reason: 'low on the horizon' };
  if (cloud != null && cloud > 40) return { visibility: 'maybe', reason: 'partly cloudy' };
  return { visibility: 'likely', reason: twilight ? 'twilight: sunlit plume' : 'dark sky' };
}

export interface LocalTime { hour: number; dayKey: string; weekday: string; exact: boolean }

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/**
 * Wall-clock time at the user. `tz` is the phone's IANA zone, synced with the
 * alert. Without it (or if it is not a zone this runtime knows) fall back to
 * the spot's longitude, which is good to about an hour: fine for "is it
 * evening" and quiet hours, not good enough to print a clock time (exact=false).
 */
export function localTime(ms: number, tz: string | undefined, longitude: number): LocalTime {
  if (tz) {
    try {
      const parts = new Intl.DateTimeFormat('en-US', {
        timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', weekday: 'short',
      }).formatToParts(new Date(ms));
      const get = (t: string) => parts.find((p) => p.type === t)?.value ?? '';
      const hour = parseInt(get('hour'), 10);
      if (Number.isFinite(hour)) {
        return { hour, dayKey: `${get('year')}-${get('month')}-${get('day')}`, weekday: get('weekday'), exact: true };
      }
    } catch (_) {
      // unknown zone: fall through
    }
  }
  const d = new Date(ms + (longitude / 15) * 3600000);
  return { hour: d.getUTCHours(), dayKey: d.toISOString().slice(0, 10), weekday: WEEKDAYS[d.getUTCDay()], exact: false };
}

/** "7:34 PM" / "19:34" in the user's zone, or null when the zone is unknown. */
export function clockLabel(ms: number, tz: string | undefined, use24h: boolean): string | null {
  if (!tz) return null;
  try {
    return new Intl.DateTimeFormat('en-US', use24h
      ? { timeZone: tz, hourCycle: 'h23', hour: '2-digit', minute: '2-digit' }
      : { timeZone: tz, hour: 'numeric', minute: '2-digit', hour12: true }).format(new Date(ms)).replace(/ /g, ' ');
  } catch (_) {
    return null;
  }
}

/** Same meaning as the app's isInQuietHours: start 23, end 7 covers 23:00-06:59. */
export function inQuietHours(hour: number, start?: number, end?: number): boolean {
  if (typeof start !== 'number' || typeof end !== 'number' || start === end) return false;
  if (start <= end) return hour >= start && hour < end;
  return hour >= start || hour < end;
}

// Timing windows, in minutes before T-0.
export const FINAL_MIN = 25;
export const FINAL_MAX = 60;
export const HEADS_UP_MIN = 6 * 60;
export const HEADS_UP_MAX = 18 * 60;
/**
 * Local hours in which the heads-up may go out (8:00 to 20:59). The heads-up
 * window is 12 hours long and the gap in these hours is 11, so every launch
 * gets a slot: the morning of an evening launch, the evening before a dawn one.
 */
export const HEADS_UP_HOURS = [8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20];
/** Never send on a schedule older than this (minutes). */
export const MAX_AGE_FINAL = 45;
export const MAX_AGE_HEADS_UP = 6 * 60;

export interface DecideInput {
  nowMs: number;
  launch: Launch;
  visibility: Visibility;
  /** Local hour at the user right now. */
  hourNow: number;
  quietStart?: number;
  quietEnd?: number;
  /** T-0 this user was last alerted about, per kind, for this launch. */
  prior: { heads_up?: number; final?: number };
  /** Minutes since the launch schedule was last fetched successfully. */
  dataAgeMin: number;
}

/**
 * Which alert, if any, to send now.
 *  - final: 25-60 minutes before a confirmed ("Go") T-0 known to the minute.
 *  - heads_up: 6-18 hours ahead, at the first daytime or evening hour, once.
 * A launch that moves gets a fresh alert for its new time; one that has not
 * moved is never alerted twice. Nothing goes out during quiet hours, for a
 * launch that is not confirmed, or on a stale schedule.
 */
export function decide(i: DecideInput): Kind | null {
  const l = i.launch;
  if (l.status !== 'Go') return null;
  if (i.visibility === 'no') return null;
  if (inQuietHours(i.hourNow, i.quietStart, i.quietEnd)) return null;
  const mins = (l.netMs - i.nowMs) / 60000;
  if (mins >= FINAL_MIN && mins <= FINAL_MAX) {
    if (l.precision !== 'minute') return null;
    if (i.dataAgeMin > MAX_AGE_FINAL) return null;
    if (i.prior.final != null && Math.abs(i.prior.final - l.netMs) < 20 * 60000) return null;
    return 'final';
  }
  if (mins >= HEADS_UP_MIN && mins <= HEADS_UP_MAX) {
    if (!HEADS_UP_HOURS.includes(i.hourNow)) return null;
    if (i.dataAgeMin > MAX_AGE_HEADS_UP) return null;
    if (i.prior.heads_up != null && Math.abs(i.prior.heads_up - l.netMs) < 6 * 3600000) return null;
    return 'heads_up';
  }
  return null;
}

export interface MessageInput {
  kind: Kind;
  nowMs: number;
  launch: Launch;
  locName: string;
  miles: number;
  look: string;
  visibility: Visibility;
  reason: string;
  cloud?: number;
  tz?: string;
  use24h: boolean;
  longitude: number;
  quietStart?: number;
  quietEnd?: number;
}

export function buildMessage(m: MessageInput): { title: string; body: string } {
  const l = m.launch;
  const clock = clockLabel(l.netMs, m.tz, m.use24h);
  const seen = m.visibility === 'likely' ? 'Likely visible' : `May be visible (${m.reason})`;
  const miles = Math.round(m.miles / 10) * 10;
  if (m.kind === 'final') {
    const mins = Math.max(5, Math.round((l.netMs - m.nowMs) / 60000 / 5) * 5);
    const clouds = m.cloud != null ? ` Clouds ${Math.round(m.cloud)}%.` : '';
    return {
      title: `${l.rocket} launches in about ${mins} min`,
      body: `${seen} from ${m.locName}. Look ${m.look}${clock ? ` at ${clock}` : ''}.${clouds} Launch times can change at the last minute.`,
    };
  }
  const now = localTime(m.nowMs, m.tz, m.longitude);
  const then = localTime(l.netMs, m.tz, m.longitude);
  const nextDay = new Date(Date.parse(`${now.dayKey}T00:00:00Z`) + 86400000).toISOString().slice(0, 10);
  const day = then.dayKey === now.dayKey ? (then.hour >= 17 ? 'tonight' : 'today')
    : then.dayKey === nextDay ? 'tomorrow' : then.weekday;
  const approx = l.precision === 'hour' ? 'around ' : '';
  const when = clock ? `${day} ${day === then.weekday ? '' : 'at '}${approx}${clock}`.replace('  ', ' ') : day;
  // Only promise the second alert if it can actually be sent: the time must be
  // known to the minute, and 45 minutes before must not be in quiet hours.
  const finalHour = localTime(l.netMs - 45 * 60000, m.tz, m.longitude).hour;
  const again = l.precision !== 'minute' ? ''
    : inQuietHours(finalHour, m.quietStart, m.quietEnd) ? ' It is during your quiet hours, so this is the only alert.'
    : ' We will alert you again shortly before.';
  return {
    title: `${l.rocket} launch ${when}`,
    body: `${seen} from ${m.locName}, about ${miles} mi to the ${m.look}. Launch times often change.${again}`,
  };
}

/** Cloud cover (%) for the forecast hour nearest `ms`, from an Open-Meteo hourly reply in GMT. */
export function cloudAt(json: unknown, ms: number): number | undefined {
  // deno-lint-ignore no-explicit-any
  const h = (json as any)?.hourly;
  const times: string[] = h?.time ?? [];
  const clouds: number[] = h?.cloud_cover ?? [];
  let best: number | undefined;
  let bestGap = 45 * 60000; // must be within the hour
  for (let i = 0; i < times.length; i++) {
    const gap = Math.abs(Date.parse(`${times[i]}:00Z`) - ms);
    if (gap <= bestGap && typeof clouds[i] === 'number') { bestGap = gap; best = clouds[i]; }
  }
  return best;
}
