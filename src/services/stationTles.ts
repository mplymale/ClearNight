import AsyncStorage from '@react-native-async-storage/async-storage';
import { parseTles, Tle } from './satellites';

// Orbital elements for the tracked stations, from CelesTrak (free, no key).
// Cached so every location refresh doesn't refetch: CelesTrak updates these
// a few times a day and asks apps not to poll more often than that.

const URL = 'https://celestrak.org/NORAD/elements/gp.php?GROUP=stations&FORMAT=tle';
const CACHE_KEY = 'cn.stationTles.v1';
const FRESH_MS = 12 * 3600000; // refetch after 12 hours
const USABLE_MS = 5 * 86400000; // older than 5 days is too inaccurate to show

interface Cached { fetchedAt: number; tles: Tle[] }

let inFlight: Promise<Tle[]> | null = null;

async function readCache(): Promise<Cached | null> {
  try {
    const raw = await AsyncStorage.getItem(CACHE_KEY);
    return raw ? (JSON.parse(raw) as Cached) : null;
  } catch {
    return null;
  }
}

async function fetchFresh(): Promise<Tle[]> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);
  try {
    const res = await fetch(URL, { signal: controller.signal });
    if (!res.ok) throw new Error(`CelesTrak ${res.status}`);
    const tles = parseTles(await res.text());
    if (tles.length === 0) throw new Error('No station elements in response');
    await AsyncStorage.setItem(CACHE_KEY, JSON.stringify({ fetchedAt: Date.now(), tles })).catch(() => {});
    return tles;
  } finally {
    clearTimeout(timer);
  }
}

/** Station elements, from cache when fresh; [] when nothing usable is available. */
export async function getStationTles(): Promise<Tle[]> {
  const cached = await readCache();
  const age = cached ? Date.now() - cached.fetchedAt : Infinity;
  if (cached && age < FRESH_MS) return cached.tles;
  // Several locations refresh at once: share one network request.
  if (!inFlight) inFlight = fetchFresh().finally(() => { inFlight = null; });
  try {
    return await inFlight;
  } catch {
    return cached && age < USABLE_MS ? cached.tles : [];
  }
}
