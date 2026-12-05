import { Location, SkyObject } from '../data/mockForecast';

// Stable keys for saved targets (favorites, Tonight's Plan, target alerts).
//
// Keys used to end in the object's POSITION in `loc.objects`
// ("0-object-3"). That list is rebuilt every night, and meteor showers (and,
// from this release, satellite passes) enter and leave it, so a saved key could
// silently point at a different object the next night. Keys now end in a slug
// of the object's NAME ("0-object-Andromeda_Galaxy"), which survives reorders.
//
// The slug never contains "-", so the long-standing `key.split('-')` parsing
// ("<locIndex>-<type>-<ref>") keeps working. Legacy numeric refs are still read
// (resolveObjectIndex) and converted once by migrateLegacyKey.

export function targetSlug(name: string): string {
  return name.trim().replace(/[^A-Za-z0-9]+/g, '_').replace(/^_+|_+$/g, '') || '_';
}

/** "<locIndex>-prime-prime" or "<locIndex>-object-<slug>" */
export function targetKey(locIndex: number | string, type: 'prime' | 'object', obj?: Pick<SkyObject, 'name'> | null): string {
  if (type === 'prime') return `${locIndex}-prime-prime`;
  return `${locIndex}-object-${obj ? targetSlug(obj.name) : '_'}`;
}

export interface ParsedTargetKey {
  locIndex: number;
  type: 'prime' | 'object';
  ref: string; // slug, 'prime', or a legacy numeric index
}

/** Parses a target key, with or without a leading "alert-". Returns null for anything else. */
export function parseTargetKey(key: string): ParsedTargetKey | null {
  const m = key.replace(/^alert-/, '').match(/^(\d+)-(prime|object)-(.+)$/);
  if (!m) return null;
  return { locIndex: parseInt(m[1], 10), type: m[2] as 'prime' | 'object', ref: m[3] };
}

export function isLegacyRef(ref: string): boolean {
  return /^\d+$/.test(ref);
}

/** Index of the referenced object in tonight's list, or -1 if it isn't in it. */
export function resolveObjectIndex(loc: Location | undefined, ref: string): number {
  if (!loc) return -1;
  if (isLegacyRef(ref)) {
    const i = parseInt(ref, 10);
    return i >= 0 && i < loc.objects.length ? i : -1;
  }
  return loc.objects.findIndex((o) => targetSlug(o.name) === ref);
}

/**
 * One-time conversion of a legacy numeric key to a name key, using tonight's
 * list (which is what the person currently sees that key pointing at).
 * Returns the key unchanged if it isn't legacy or can't be resolved.
 */
export function migrateLegacyKey(key: string, locations: Location[]): string {
  const p = parseTargetKey(key);
  if (!p || p.type !== 'object' || !isLegacyRef(p.ref)) return key;
  const loc = locations[p.locIndex];
  const obj = loc?.objects[parseInt(p.ref, 10)];
  if (!obj) return key;
  const prefix = key.startsWith('alert-') ? 'alert-' : '';
  return prefix + targetKey(p.locIndex, 'object', obj);
}
