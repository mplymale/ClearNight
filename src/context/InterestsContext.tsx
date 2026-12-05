import React, { createContext, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEY = 'clearnight:interests';

export interface Interests {
  milky: boolean;
  deep: boolean;
  planets: boolean;
  meteors: boolean;
  aurora: boolean;
  /** Satellites (space station passes) and rocket launches. */
  space: boolean;
}

export type InterestKey = keyof Interests;

const DEFAULT_INTERESTS: Interests = { milky: false, deep: false, planets: false, meteors: false, aurora: false, space: false };

// Interests saved before 1.0.7 have no aurora/space keys. Those users never
// got to choose them, so they start ON (changeable in the Interests tab).
function withNewKeys(saved: Partial<Interests>): Interests {
  return {
    ...DEFAULT_INTERESTS,
    ...saved,
    aurora: saved.aurora ?? true,
    space: saved.space ?? true,
  };
}

interface InterestsCtx {
  interests: Interests;
  setInterests: (next: Interests) => void;
  /** Flip one interest; saved right away. */
  toggleInterest: (k: InterestKey) => void;
}

const InterestsContext = createContext<InterestsCtx>({
  interests: DEFAULT_INTERESTS,
  setInterests: () => {},
  toggleInterest: () => {},
});

export function InterestsProvider({ children }: { children: React.ReactNode }) {
  const [interests, setInterestsState] = useState<Interests>(DEFAULT_INTERESTS);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const saved = await AsyncStorage.getItem(STORAGE_KEY);
        if (saved) setInterestsState(withNewKeys(JSON.parse(saved)));
      } catch {
        // Corrupt/unavailable storage — start fresh.
      } finally {
        setHydrated(true);
      }
    })();
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(interests)).catch(() => {});
  }, [interests, hydrated]);

  const setInterests = (next: Interests) => setInterestsState(next);
  const toggleInterest = (k: InterestKey) => setInterestsState((prev) => ({ ...prev, [k]: !prev[k] }));

  return (
    <InterestsContext.Provider value={{ interests, setInterests, toggleInterest }}>
      {children}
    </InterestsContext.Provider>
  );
}

export const useInterests = () => useContext(InterestsContext);
