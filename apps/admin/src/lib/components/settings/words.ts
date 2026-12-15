// How the live settings are spoken of: their groups, each setting's name
// and what it does, where its value comes from, and values in words
// ("30 min", "Saturday", "1,500 coins").
import { CalendarClock, Coins, Gamepad2, Gauge, MessagesSquare, Trophy, type LucideIcon } from "@lucide/svelte";
import { msg } from "#lib/i18n/index.ts";
import { locale } from "#lib/locale.svelte.ts";
import { offsetLabel } from "#lib/ops.ts";
import type { Setting, SettingValue } from "#lib/types.ts";

/** The groups, in order: their name, what they are about, their icon. */
export const GROUPS: [string, string, string, LucideIcon][] = [
  ["games", msg("Games"), msg("The shot clock and coming back after losing the connection"), Gamepad2],
  ["lounge", msg("The lounge"), msg("The welcome message, the chat and the “looking for a game” board"), MessagesSquare],
  ["limits", msg("Limits"), msg("What one address and one connection may do"), Gauge],
  ["tournaments", msg("Tournaments"), msg("How many at once, no-shows and the house's cut"), Trophy],
  ["weekly_cup", msg("The weekly cup"), msg("When it is played and how"), CalendarClock],
  ["economy", msg("Economy"), msg("Prices, the daily bonus and VIP's item of the month"), Coins],
];

/** Each setting's name and what it does, in the portal's languages (the
 * server's own words, in English, for one this portal doesn't know). */
const WORDS: Record<string, [string, string]> = {
  shot_clock_secs: [msg("Shot clock"), msg("Seconds for each shot (from the next shot clock).")],
  reconnect_grace_secs: [msg("Time to come back"), msg("Seconds a player who lost the connection has to come back before losing the game.")],
  motd: [msg("Welcome message"), msg("The message at the top of the lounge.")],
  chat_history: [msg("Chat lines kept"), msg("Lounge chat lines kept and shown to who arrives.")],
  seek_lifetime_secs: [msg("“Looking for a game” notes"), msg("Seconds a note stays on the board.")],
  max_connections_per_ip: [msg("Connections per address"), msg("Connections at once from one address (a home, a phone; IPv6 by its /64).")],
  messages_per_sec: [msg("Messages per second"), msg("Messages a second one connection may send, sustained (aiming sends about 20). New connections.")],
  message_burst: [msg("Message burst"), msg("Messages one connection may send at once. New connections.")],
  max_open_tournaments: [msg("Tournaments at once"), msg("Tournaments open at once (taking names or running).")],
  tournament_no_show_secs: [msg("No-show"), msg("Seconds a tournament player may be missing when their game is ready before losing it.")],
  tournament_house_cut_percent: [
    msg("The house's cut"),
    msg("Percent of the entry fees the house keeps (coins that leave the economy); the rest is prizes. Tournaments opened from now on."),
  ],
  cup_enabled: [msg("Weekly cup on"), msg("The server organises the weekly cup.")],
  cup_name: [msg("Name"), msg("The cup's name (“Saturday Cup”).")],
  cup_weekday: [msg("Day"), msg("The day of the week it is played.")],
  cup_time: [msg("Time"), msg("When it starts, in the time zone below.")],
  cup_utc_offset_minutes: [msg("Time zone"), msg("The local time's offset from UTC, in minutes (Brasília: −180).")],
  cup_rules: [msg("Rules"), msg("The rules it is played under.")],
  cup_format: [msg("Format"), msg("Arena (points until time is up) or knockout.")],
  cup_minutes: [msg("Arena length"), msg("How long an arena lasts, in minutes.")],
  cup_size: [msg("Knockout seats"), msg("A knockout's seats.")],
  cup_entry_fee: [msg("Entry fee"), msg("Coins to enter (0: free).")],
  cup_house_prize: [msg("Prize from the house"), msg("Coins the house adds to the prizes.")],
  name_change_price: [msg("Username change price"), msg("Coins a username change costs once the free ones are used (0: no more changes).")],
  daily_bonus_base: [msg("Daily bonus, first day"), msg("The daily bonus's coins on the first day.")],
  daily_bonus_step: [msg("Daily bonus, each day more"), msg("Coins more each day in a row (the streak ends on a day missed).")],
  daily_streak_days: [msg("Daily bonus, top day"), msg("The day of the streak whose bonus is the highest (it stays there after).")],
  time_attack_prize_1: [msg("Against the clock: 1st place"), msg("Coins to the week's quickest player, paid on Monday.")],
  time_attack_prize_2: [msg("Against the clock: 2nd place"), msg("Coins to the week's second quickest, paid on Monday.")],
  time_attack_prize_3: [msg("Against the clock: 3rd place"), msg("Coins to the week's third quickest, paid on Monday.")],
  vip_month_item: [msg("VIP's item of the month"), msg("Instead of the catalogue's vip_month_YYYY_MM (empty: the catalogue's).")],
};

/** Settings counted in coins (their value is shown as coins). */
const COINS = new Set([
  "cup_entry_fee", "cup_house_prize", "name_change_price", "daily_bonus_base", "daily_bonus_step", "time_attack_prize_1", "time_attack_prize_2", "time_attack_prize_3",
]);

/** Where a value comes from: its name, the badge's tone, what it means. */
const SOURCES: Record<string, [string, string, string]> = {
  default: [msg("Built in"), "outline", msg("The server's own value")],
  env: [msg("Environment"), "info", msg("From an environment variable of the server")],
  portal: [msg("Set here"), "accent", msg("Set in this portal: it wins over the environment until it is reset")],
};

export const WEEKDAYS = [0, 1, 2, 3, 4, 5, 6];

/** A setting's group: its name, what it is about and its icon (a group
 * this portal doesn't know: its key). */
export function groupLook(g: string): { name: string; about: string | null; icon: LucideIcon | null } {
  const m = GROUPS.find((x) => x[0] === g);
  return m ? { name: locale.t(m[1]), about: locale.t(m[2]), icon: m[3] } : { name: g, about: null, icon: null };
}

/** Where a setting's value comes from, in words: [name, badge tone, what it means]. */
export function sourceWords(source: string): [string, string, string] {
  const s = Object.hasOwn(SOURCES, source) ? SOURCES[source] : undefined;
  return s ? [locale.t(s[0]), s[1], locale.t(s[2])] : [source, "", ""];
}

/** A day of the week (0: Sunday), as a calendar names it ("Saturday"). */
export function weekday(d: number): string {
  const { lang } = locale;
  const w = new Intl.DateTimeFormat(lang, { weekday: "long", timeZone: "UTC" }).format(new Date(Date.UTC(2026, 10, 1 + d)));
  return w.charAt(0).toLocaleUpperCase(lang) + w.slice(1);
}

/** A length of time, exact: "45 s", "1 min 30 s", "30 min", "2 hours", "1 day". */
export function seconds(n: number): string {
  const { tf, fmtNum, fmtMinutes, fmtDuration } = locale;
  if (n < 60) return tf("{s} s", { s: fmtNum(n) });
  if (n % 60) return tf("{m} min {s} s", { m: fmtNum(Math.floor(n / 60)), s: fmtNum(n % 60) });
  if (n % 3600 === 0) return fmtMinutes(n / 60);
  return fmtDuration(n);
}

/** A choice's value in words ("Official rules", "Knockout"). */
export function choiceWord(v: string): string {
  const { t } = locale;
  return ({ brazilian: t("Brazilian rules"), official: t("Official rules"), arena: t("Arena"), knockout: t("Knockout") } as Record<string, string>)[v] || v;
}

/** A setting's name and what it does, in the language chosen. */
export function settingWords(s: Setting): [string, string] {
  const w = Object.hasOwn(WORDS, s.key) ? WORDS[s.key] : undefined;
  return w ? [locale.t(w[0]), locale.t(w[1])] : [s.key, s.description];
}

/** A number of the setting in its unit (a range's ends, its value). */
function amount(s: Setting, n: number): string {
  const { tf, tn, fmtNum, fmtPct } = locale;
  if (s.key.endsWith("_secs")) return seconds(n);
  if (s.key === "cup_minutes") return seconds(n * 60);
  if (s.key.endsWith("_percent")) return fmtPct(n, 0);
  if (s.key === "cup_utc_offset_minutes") return offsetLabel(n);
  if (s.key === "chat_history") return tn(n, "{n} line", "{n} lines");
  if (s.key === "daily_streak_days") return tn(n, "{n} day", "{n} days");
  if (COINS.has(s.key)) return tf("{n} coins", { n: fmtNum(n) });
  return fmtNum(n);
}

/** A value in words; null for none. */
export function showValue(s: Setting, v: SettingValue | null | undefined): string | null {
  const { t } = locale;
  if (v === null || v === undefined) return null;
  if (s.type === "bool") return v ? t("On") : t("Off");
  if (s.type === "choice") return choiceWord(String(v));
  if (s.key === "cup_weekday") return weekday(Number(v));
  if (s.key === "cup_entry_fee" && v === 0) return t("free");
  if (s.type === "int" && typeof v === "number") return amount(s, v);
  if (v === "") return s.type === "item" ? t("The catalogue's") : t("empty");
  return String(v);
}

/** The values allowed, in words; null when the control says it. */
export function rangeText(s: Setting): string | null {
  const { tf, fmtNum } = locale;
  const r = s.range || {};
  if (s.type === "int" && s.key !== "cup_weekday" && r.min !== undefined && r.max !== undefined) {
    return tf("{min} to {max}", { min: amount(s, r.min), max: amount(s, r.max) });
  }
  if (s.type === "text" && r.max_length) return tf("{n} characters at most.", { n: fmtNum(r.max_length) });
  return null;
}

/** What a number means when its unit says more than the figure ("30 min"). */
export function meaning(s: Setting, v: SettingValue): string | null {
  if (s.type !== "int" || s.key === "cup_weekday" || typeof v !== "number") return null;
  const m = showValue(s, v);
  return m && m !== locale.fmtNum(v) ? m : null;
}
