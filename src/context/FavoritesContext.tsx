import React, { createContext, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Location } from '../data/mockForecast';
import { migrateLegacyKey, parseTargetKey, resolveObjectIndex } from '../services/targetKeys';
import { useLocations } from './LocationsContext';

const STORAGE_KEY = 'clearnight:favorites';

interface FavoritesCtx {
  favorites: Set<string>;
  hydrated: boolean;
  toggleFavorite: (key: string) => void;
  addFavorite: (key: string) => void;
  isFavorite: (key: string) => boolean;
  removeLocationFavorites: (removedIndex: number) => void;
}

const FavoritesContext = createContext<FavoritesCtx>({
  favorites: new Set(),
  hydrated: false,
  toggleFavorite: () => {},
  addFavorite: () => {},
  isFavorite: () => false,
  removeLocationFavorites: () => {},
});

export function FavoritesProvider({ children }: { children: React.ReactNode }) {
  const [favorites, setFavorites] = useState<Set<string>>(new Set());
  const [hydrated, setHydrated] = useState(false);
  const { locations } = useLocations();

  // One-time-per-key conversion of legacy position keys ("0-object-3") to
  // name keys, using tonight's list (what the star currently shows on).
  // Idempotent: only legacy keys change, so re-running is a no-op.
  useEffect(() => {
    if (!hydrated) return;
    setFavorites((prev) => {
      let changed = false;
      const next = new Set<string>();
      for (const k of prev) {
        const n = migrateLegacyKey(k, locations);
        if (n !== k) changed = true;
        next.add(n);
      }
      return changed ? next : prev;
    });
  }, [hydrated, locations]);

  useEffect(() => {
    (async () => {
      try {
        const saved = await AsyncStorage.getItem(STORAGE_KEY);
        if (saved) setFavorites(new Set(JSON.parse(saved)));
      } catch {
        // Corrupt/unavailable storage — start fresh.
      } finally {
        setHydrated(true);
      }
    })();
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(Array.from(favorites))).catch(() => {});
  }, [favorites, hydrated]);

  const toggleFavorite = (key: string) =>
    setFavorites((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });

  const addFavorite = (key: string) =>
    setFavorites((prev) => new Set(prev).add(key));

  const isFavorite = (key: string) => favorites.has(key);

  // Drop all favorites for the removed location and shift higher-index locations down.
  const removeLocationFavorites = (removedIndex: number) =>
    setFavorites((prev) => {
      const next = new Set<string>();
      for (const key of prev) {
        const parts = key.split('-');
        const loc = Number(parts[0]);
        if (loc === removedIndex) continue; // drop this location's favorites
        if (loc > removedIndex) {
          next.add(`${loc - 1}-${parts.slice(1).join('-')}`); // shift down
        } else {
          next.add(key);
        }
      }
      return next;
    });

  return (
    <FavoritesContext.Provider value={{ favorites, hydrated, toggleFavorite, addFavorite, isFavorite, removeLocationFavorites }}>
      {children}
    </FavoritesContext.Provider>
  );
}

export const useFavorites = () => useContext(FavoritesContext);

// Plan/favorite keys look like "<locIndex>-prime-prime" or "<locIndex>-object-<name slug>"
// (see services/targetKeys). Returns the indices in tonight's list of the
// favorited objects for a location, ascending; favorites not up tonight are skipped.
export function favoritedObjectIndices(favorites: Set<string>, locIndex: number, loc: Location | undefined): number[] {
  const indices: number[] = [];
  for (const key of favorites) {
    const p = parseTargetKey(key);
    if (!p || p.locIndex !== locIndex || p.type !== 'object') continue;
    const idx = resolveObjectIndex(loc, p.ref);
    if (idx >= 0) indices.push(idx);
  }
  return indices.sort((a, b) => a - b);
}
