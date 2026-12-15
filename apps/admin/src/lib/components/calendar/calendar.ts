// The calendar's kinds of things, and how a month's week lays them out.
import { CalendarDays, Gavel, Percent, Star, Trophy, Wrench, Zap, type LucideIcon } from "@lucide/svelte";
import { msg } from "#lib/i18n/index.ts";
import { dayStart } from "#lib/ops.ts";
import type { CalendarItem, CalendarKind } from "#lib/types.ts";

/** Each kind: its name, icon, colour (what it is: boosts green, tournaments
 * blue, the shop's sales gold, maintenance red…) and page. */
export const KINDS: Record<CalendarKind, [string, LucideIcon, string, string]> = {
  event: [msg("Boosts"), Zap, "k-event", "/events"],
  tournament: [msg("Tournaments"), Trophy, "k-tournament", "/tournaments"],
  weekly_cup: [msg("The weekly cup"), Trophy, "k-cup", "/tournaments"],
  promotion: [msg("Promotions"), Percent, "k-promotion", "/promotions"],
  maintenance: [msg("Maintenance"), Wrench, "k-maintenance", "/maintenance"],
  auction: [msg("Auctions"), Gavel, "k-auction", "/auctions"],
  vip_item: [msg("VIP's item of the month"), Star, "k-vip", "/settings#group-economy"],
};
export const ALL = Object.keys(KINDS) as CalendarKind[];
export const kindOf = (k: string): [string, LucideIcon, string, string] =>
  Object.hasOwn(KINDS, k) ? KINDS[k as CalendarKind] : [k, CalendarDays, "", "/calendar"];

export const monthKey = (d: Date) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0");
/** The local day after `d`, at midnight. */
export const nextDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1);

/** A thing's bar in a week: its first and last day (0–6), its lane. */
export interface Bar {
  i: CalendarItem;
  a: number;
  b: number;
  lane: number;
}

/** The lanes a week's things take: each on the first lane free on all its days. */
export function weekBars(items: CalendarItem[], week: Date[]): Bar[] {
  const bounds = week.map((d) => [dayStart(d), dayStart(nextDay(d))]);
  const on = items
    .map((i) => {
      const days = bounds.map(([s, e], k) => (i.starts_at < e && Math.max(i.ends_at, i.starts_at + 1) > s ? k : -1)).filter((k) => k >= 0);
      return days.length ? { i, a: days[0], b: days[days.length - 1] } : null;
    })
    .filter((x): x is { i: CalendarItem; a: number; b: number } => !!x)
    // The longest first (they read as the week's background), then by start.
    .sort((x, y) => y.b - y.a - (x.b - x.a) || x.i.starts_at - y.i.starts_at);
  const lanes: number[][] = [];
  return on.map((x) => {
    let lane = lanes.findIndex((used) => used.every((k) => k < x.a || k > x.b));
    if (lane < 0) lane = lanes.push([]) - 1;
    for (let k = x.a; k <= x.b; k++) lanes[lane].push(k);
    return { ...x, lane };
  });
}

/** Lanes shown in a week before "+n more". */
export const LANES = 4;

/** The agenda's days: what is on from a day ago, by the local day it starts
 * (what started before today shows under today), in order. */
export function agendaDays(items: CalendarItem[], now: number): [number, CalendarItem[]][] {
  const list = items.filter((i) => i.ends_at > now - 86400).sort((a, b) => a.starts_at - b.starts_at);
  const todayStart = dayStart(new Date(now * 1000));
  const byDay = new Map<number, CalendarItem[]>();
  for (const i of list) {
    const k = dayStart(new Date(Math.max(i.starts_at, todayStart) * 1000));
    byDay.set(k, [...(byDay.get(k) || []), i]);
  }
  return [...byDay.entries()];
}
