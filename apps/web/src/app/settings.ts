import { create } from 'zustand';

/**
 * App-wide preferences for this browser (not part of any sentence). Each setting has its own
 * localStorage key; Suggestions is `tarkeeb.suggestions`, off by default
 * (docs/HANDOFF-labelling-flow.md §3f).
 */
interface Settings {
  /** Suggest links as you label (dashed links, the Suggested row, Enter to accept). */
  suggestions: boolean;
  set: (patch: Partial<Omit<Settings, 'set'>>) => void;
}

const KEY = 'tarkeeb.suggestions';
const read = () => {
  try {
    return localStorage.getItem(KEY) === 'true';
  } catch {
    return false;
  }
};

export const useSettings = create<Settings>()((set) => ({
  suggestions: read(),
  set: (patch) => {
    if (patch.suggestions !== undefined) {
      try {
        localStorage.setItem(KEY, String(patch.suggestions));
      } catch {
        // Storage can be unavailable (private mode); the setting then lasts for this visit.
      }
    }
    set(patch);
  },
}));
