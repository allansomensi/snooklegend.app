// The staff member's language and theme, remembered in this browser.
import { browserLang, isLang, type Lang } from "./i18n/index.ts";

export type Theme = "dark" | "light";
/** Each theme's background (--bg in app.css): the colour of a phone's bars
 * around the portal (`theme-color`; src/app.html sets it before the first paint). */
export const THEME_COLORS: Record<Theme, string> = { dark: "#09090b", light: "#f6f6f7" };
export const KEYS = { lang: "snook-legend-admin-lang", theme: "snook-legend-admin-theme" } as const;

export interface Prefs {
  lang: Lang;
  theme: Theme;
}

function read(k: string): string | null {
  try {
    return localStorage.getItem(k);
  } catch {
    return null;
  }
}

function write(k: string, v: string) {
  try {
    localStorage.setItem(k, v);
  } catch {
    /* private mode: kept for this visit */
  }
}

function initial(): Prefs {
  const lang = read(KEYS.lang);
  const theme = read(KEYS.theme);
  return {
    lang: isLang(lang) ? lang : browserLang(),
    theme: theme === "light" || theme === "dark" ? theme : matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark",
  };
}

function apply({ lang, theme }: Prefs) {
  const root = document.documentElement;
  root.dataset.theme = theme;
  root.lang = lang;
  document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')?.setAttribute("content", THEME_COLORS[theme]);
}

class PrefsStore {
  #state = $state<Prefs>(initial());

  constructor() {
    apply(this.#state);
  }

  get lang(): Lang {
    return this.#state.lang;
  }

  get theme(): Theme {
    return this.#state.theme;
  }

  set(next: Partial<Prefs>) {
    this.#state = { ...this.#state, ...next };
    if (next.lang) write(KEYS.lang, next.lang);
    if (next.theme) write(KEYS.theme, next.theme);
    apply(this.#state);
  }
}

/** The language and theme: reading them in a component follows their changes. */
export const prefs = new PrefsStore();
