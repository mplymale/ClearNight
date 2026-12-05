import { SKYGLOW_BASE } from '../config/skyglow';
import { SKYGLOW_CELLS } from '../data/skyglowCells';

// Sky brightness at any point on Earth from ClearNight's own sky-glow grid
// (2024 satellite night lights run through a glow model; see tools/skyglow).
//
// The grid is served as 5x5 degree blocks of 300x300 bytes (one byte per
// arc-minute): zenith brightness = 22.0 - 0.025 * byte, in mag/arcsec^2.
// Coverage is 60 S to 76 N; blocks with no glow at all aren't stored.

export interface SkyReading {
  /** Zenith sky brightness, mag/arcsec^2. 22.0 = natural dark sky; lower = brighter. */
  mag: number;
  bortle: number;
}

const LAT_TOP = 76;
const LAT_BOTTOM = -60;
const CELL_DEG = 5;
const N = 300;
// Lower edge of Bortle classes 1..8, in mag/arcsec^2.
const BORTLE_EDGES = [21.99, 21.89, 21.69, 20.49, 19.5, 18.94, 18.38, 17.8];

export function bortleFromMag(mag: number): number {
  let b = 1;
  for (const edge of BORTLE_EDGES) if (mag < edge) b += 1;
  return b;
}

const cache = new Map<string, Promise<Uint8Array>>();

function loadCell(name: string): Promise<Uint8Array> {
  let p = cache.get(name);
  if (!p) {
    p = (async () => {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 12000);
      try {
        const res = await fetch(`${SKYGLOW_BASE}/cells/${name}.bin`, { signal: controller.signal });
        if (!res.ok) throw new Error(`skyglow cell ${name}: ${res.status}`);
        const bytes = new Uint8Array(await res.arrayBuffer());
        if (bytes.length !== N * N) throw new Error(`skyglow cell ${name}: ${bytes.length} bytes`);
        return bytes;
      } finally {
        clearTimeout(timer);
      }
    })();
    cache.set(name, p);
    p.catch(() => cache.delete(name)); // a failed download can be retried later
  }
  return p;
}

/**
 * Sky brightness at a point. Resolves to null when it can't be determined
 * (outside 60 S - 76 N, or the data couldn't be downloaded): callers keep
 * whatever estimate they already have.
 */
export async function skyAt(lat: number, lon: number): Promise<SkyReading | null> {
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || lat >= LAT_TOP || lat <= LAT_BOTTOM) return null;
  const x = ((((lon + 180) % 360) + 360) % 360) * 60; // arc-minutes east of 180 W
  const y = (LAT_TOP - lat) * 60; // arc-minutes south of 76 N
  const col = Math.min(Math.floor(x), 360 * 60 - 1);
  const row = Math.floor(y);
  const name = `${Math.floor(row / N)}_${Math.floor(col / N)}`;
  if (!SKYGLOW_CELLS.has(name)) return { mag: 22, bortle: 1 };
  try {
    const cell = await loadCell(name);
    const mag = Math.round((22 - 0.025 * cell[(row % N) * N + (col % N)]) * 100) / 100;
    return { mag, bortle: bortleFromMag(mag) };
  } catch {
    return null;
  }
}
