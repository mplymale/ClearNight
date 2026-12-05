// Where ClearNight's own sky-glow data lives (built by tools/skyglow). Public, read-only files.
export const SKYGLOW_BASE =
  process.env.EXPO_PUBLIC_SKYGLOW_BASE ?? 'https://czwwqragxwvjynlhlagh.supabase.co/storage/v1/object/public/skyglow';

/** Map layer: 512px PNG tiles, zoom 0-7. */
export const SKYGLOW_TILES = `${SKYGLOW_BASE}/tiles/{z}/{x}/{y}.png`;
