// How the staff member arranged the portal, remembered in this browser:
// the sidebar folded to a rail of icons, the groups of sections folded,
// and the players opened lately (the command palette offers them first).
import { useSyncExternalStore } from "react";

export interface LayoutPrefs {
  rail: boolean;
  /** The groups folded (their English names). */
  folded: string[];
  /** Usernames, the latest first. */
  recent: string[];
}

const KEY = "snook-legend-admin-layout";
const RECENT = 8;
const EMPTY: LayoutPrefs = { rail: false, folded: [], recent: [] };

let state: LayoutPrefs | null = null;
const listeners = new Set<() => void>();

function read(): LayoutPrefs {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || "null");
    if (v && typeof v === "object") {
      return {
        rail: v.rail === true,
        folded: Array.isArray(v.folded) ? v.folded.filter((x: unknown) => typeof x === "string") : [],
        recent: Array.isArray(v.recent) ? v.recent.filter((x: unknown) => typeof x === "string").slice(0, RECENT) : [],
      };
    }
  } catch {
    /* private mode, or something else written there */
  }
  return EMPTY;
}

export const layoutPrefs = {
  subscribe(l: () => void) {
    listeners.add(l);
    return () => listeners.delete(l);
  },
  get(): LayoutPrefs {
    state ??= read();
    return state;
  },
  set(next: Partial<LayoutPrefs>) {
    state = { ...layoutPrefs.get(), ...next };
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch {
      /* private mode: kept for this visit */
    }
    for (const l of listeners) l();
  },
  /** A player's page was opened. */
  visited(name: string) {
    const recent = [name, ...layoutPrefs.get().recent.filter((n) => n.toLowerCase() !== name.toLowerCase())].slice(0, RECENT);
    if (recent.join("\n") !== layoutPrefs.get().recent.join("\n")) layoutPrefs.set({ recent });
  },
};

export function useLayoutPrefs(): LayoutPrefs {
  return useSyncExternalStore(layoutPrefs.subscribe, layoutPrefs.get, () => EMPTY);
}
