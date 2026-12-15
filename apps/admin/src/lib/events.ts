// The game's events (experience or coins multiplied, themed tournaments)
// in words, and the time fields of their forms.
import { CalendarDays, Coins, Star, Trophy, type LucideIcon } from "@lucide/svelte";
import { msg } from "./i18n/index.ts";
import { locale } from "./locale.svelte.ts";
import type { GameEvent } from "./types.ts";
import { rulesName } from "./words.ts";

/** Each kind of event: its name, icon and tone. */
export const EVENT_KINDS: Record<string, [string, LucideIcon, string]> = {
  xp: [msg("Experience"), Star, "success"],
  coins: [msg("Coins from games"), Coins, "warning"],
  tournament: [msg("Themed tournament"), Trophy, "info"],
};
export const eventKind = (k: string): [string, LucideIcon, string] => (Object.hasOwn(EVENT_KINDS, k) ? EVENT_KINDS[k] : undefined) ?? [k, CalendarDays, ""];

/** Each status: its name and the badge's classes. */
export const EVENT_STATUS: Record<string, [string, string]> = {
  live: [msg("Running"), "success dot"],
  scheduled: [msg("Scheduled"), "info"],
  ended: [msg("Ended"), ""],
  cancelled: [msg("Called off"), "danger"],
};

export type EventShape = Pick<
  GameEvent,
  "kind" | "multiplier" | "rules" | "format" | "size" | "rated" | "entry_fee" | "prize" | "starts_at" | "ends_at" | "champion_share" | "item_prize"
>;

/** What an event does, in a line. */
export function eventWhat(e: EventShape): string {
  const { t, tf, fmtNum, fmtMinutes } = locale;
  if (e.kind === "tournament") {
    return [
      rulesName(e.rules),
      e.format === "arena" ? tf("Arena · {time}", { time: fmtMinutes(Math.round((e.ends_at - e.starts_at) / 60) || 0) }) : tf("Knockout · {n} seats", { n: e.size }),
      e.rated ? t("rated") : t("casual"),
      e.entry_fee ? tf("entry {n} coins", { n: fmtNum(e.entry_fee) }) : t("free entry"),
      e.prize ? tf("the house adds {n} coins", { n: fmtNum(e.prize) }) : null,
      e.champion_share ? tf("{n}% to the champion", { n: e.champion_share }) : null,
      e.item_prize ? tf("item for the champion: {item}", { item: e.item_prize }) : null,
    ]
      .filter(Boolean)
      .join(" · ");
  }
  return tf("{what} ×{n}", { what: t(eventKind(e.kind)[0]), n: e.multiplier });
}

const pad2 = (n: number) => String(n).padStart(2, "0");

/** A time for a datetime-local field (the viewer's time zone). */
export function toLocalInput(secs: number): string {
  const d = new Date(secs * 1000);
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}T${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}
export const fromLocalInput = (v: string) => (v ? Math.floor(new Date(v).getTime() / 1000) : NaN);

/** The viewer's time zone, as "UTC−03:00". */
export function zoneLabel(): string {
  const off = -new Date().getTimezoneOffset();
  return "UTC" + (off >= 0 ? "+" : "−") + pad2(Math.floor(Math.abs(off) / 60)) + ":" + pad2(Math.abs(off) % 60);
}

/** The next `weekday` (0 Sunday … 6 Saturday) at `hour`:`minute`, local,
 * strictly after `from`. */
export function nextAt(weekday: number, hour: number, minute: number, from = new Date()): Date {
  const d = new Date(from);
  d.setHours(hour, minute, 0, 0);
  let add = (weekday - d.getDay() + 7) % 7;
  if (add === 0 && d <= from) add = 7;
  d.setDate(d.getDate() + add);
  return d;
}
