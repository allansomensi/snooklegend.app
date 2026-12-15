// The words (t, tf, tn) and formats (fmtNum, fmtDate…) of the language
// chosen. Every function reads the language when called, so a component
// that shows their result follows a change of language.
import { setApiWords } from "./api.ts";
import { formatters, type Formatters } from "./format.ts";
import { loadLang, translator, type Lang, type Translator, type Vars } from "./i18n/index.ts";
import { prefs, type Theme } from "./prefs.svelte.ts";

class Locale {
  #tr: Translator = $derived(translator(prefs.lang));
  #fmt: Formatters = $derived(formatters(this.#tr));

  get lang(): Lang {
    return prefs.lang;
  }
  get theme(): Theme {
    return prefs.theme;
  }
  /** Changes the language once its words are loaded. */
  setLang = async (lang: Lang) => {
    await loadLang(lang);
    prefs.set({ lang });
  };
  setTheme = (theme: Theme) => prefs.set({ theme });

  t = (s: string) => this.#tr.t(s);
  tf = (s: string, vars: Vars) => this.#tr.tf(s, vars);
  tn = (n: number, one: string, many: string) => this.#tr.tn(n, one, many);

  fmtNum: Formatters["fmtNum"] = (n) => this.#fmt.fmtNum(n);
  fmtPct: Formatters["fmtPct"] = (x, digits) => this.#fmt.fmtPct(x, digits);
  fmtDate: Formatters["fmtDate"] = (s) => this.#fmt.fmtDate(s);
  fmtDateOnly: Formatters["fmtDateOnly"] = (s) => this.#fmt.fmtDateOnly(s);
  fmtClock: Formatters["fmtClock"] = (s) => this.#fmt.fmtClock(s);
  fmtClockSecs: Formatters["fmtClockSecs"] = (d) => this.#fmt.fmtClockSecs(d);
  fmtDay: Formatters["fmtDay"] = (day) => this.#fmt.fmtDay(day);
  fmtDayLong: Formatters["fmtDayLong"] = (day) => this.#fmt.fmtDayLong(day);
  ago: Formatters["ago"] = (s) => this.#fmt.ago(s);
  fmtDuration: Formatters["fmtDuration"] = (secs) => this.#fmt.fmtDuration(secs);
  fmtMinutes: Formatters["fmtMinutes"] = (min) => this.#fmt.fmtMinutes(min);
  fmtBytes: Formatters["fmtBytes"] = (b) => this.#fmt.fmtBytes(b);
  money: Formatters["money"] = (cents, currency) => this.#fmt.money(cents, currency);
  countryName: Formatters["countryName"] = (code) => this.#fmt.countryName(code);

  constructor() {
    // The API's errors in the same words (t and tf read the language when called).
    setApiWords({ t: this.t, tf: this.tf });
  }
}

/**
 * The portal's words and formats. Destructure what a component uses:
 *
 *     const { t, tf, fmtNum } = locale;
 */
export const locale = new Locale();
