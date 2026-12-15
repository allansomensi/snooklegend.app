// How the staff member arranged the portal, remembered in this browser:
// the sidebar folded to a rail of icons, the groups of sections folded,
// and the players opened lately (the command palette offers them first).

export interface LayoutPrefs {
  rail: boolean;
  /** The groups folded (their English names). */
  folded: string[];
  /** Usernames, the latest first. */
  recent: string[];
}

const KEY = "snook-legend-admin-layout";
const RECENT = 8;

const strings = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : []);

function read(): LayoutPrefs {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(KEY) || "null");
    if (v && typeof v === "object") {
      const o = v as Record<string, unknown>;
      return { rail: o.rail === true, folded: strings(o.folded), recent: strings(o.recent).slice(0, RECENT) };
    }
  } catch {
    /* private mode, or something else written there */
  }
  return { rail: false, folded: [], recent: [] };
}

class LayoutPrefsStore {
  #state = $state<LayoutPrefs>(read());

  get rail() {
    return this.#state.rail;
  }
  get folded() {
    return this.#state.folded;
  }
  get recent() {
    return this.#state.recent;
  }

  set(next: Partial<LayoutPrefs>) {
    this.#state = { ...this.#state, ...next };
    try {
      localStorage.setItem(KEY, JSON.stringify(this.#state));
    } catch {
      /* private mode: kept for this visit */
    }
  }

  /** A group of the sidebar folded or opened. */
  toggleGroup(group: string) {
    const folded = this.folded.includes(group) ? this.folded.filter((g) => g !== group) : [...this.folded, group];
    this.set({ folded });
  }

  /** A player's page was opened. */
  visited(name: string) {
    const recent = [name, ...this.recent.filter((n) => n.toLowerCase() !== name.toLowerCase())].slice(0, RECENT);
    if (recent.join("\n") !== this.recent.join("\n")) this.set({ recent });
  }
}

export const layoutPrefs = new LayoutPrefsStore();
