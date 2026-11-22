import { create } from 'zustand';
import { persist } from 'zustand/middleware';

/** App-wide preferences for this browser (not part of any sentence). */
interface Settings {
  /** Suggest links as you label (dashed links, the Suggested row, Enter to accept). */
  suggestions: boolean;
  set: (patch: Partial<Omit<Settings, 'set'>>) => void;
}

export const useSettings = create<Settings>()(
  persist(
    (set) => ({
      suggestions: false,
      set: (patch) => set(patch),
    }),
    { name: 'tarkeeb.settings', version: 1 },
  ),
);
