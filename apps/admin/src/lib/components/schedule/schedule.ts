// What the operations pages share: a status's words, the usual starts and
// ends, when a scheduled thing starts or ends in words, a short date, and a
// past thing's line in the table of history. Its components are beside it:
// a start and an end with quick picks (RangeFields), a running thing's
// progress (Progress), a status badge (StatusBadge), a scheduled thing's
// card (ScheduleCard), the table of past ones (PastTable), and a titled
// section of cards (Section, EmptyCard).
import type { LucideIcon } from "@lucide/svelte";
import { nextAt } from "#lib/events.ts";
import { msg } from "#lib/i18n/index.ts";
import { locale } from "#lib/locale.svelte.ts";

/** Each status: its name and the badge's classes. */
export const STATUS: Record<string, [string, string]> = {
  live: [msg("Running"), "success dot"],
  open: [msg("Open"), "success dot"],
  scheduled: [msg("Scheduled"), "info"],
  coming: [msg("Coming"), "info"],
  due: [msg("Starting now"), "warning dot"],
  started: [msg("Under way"), "warning dot"],
  ended: [msg("Ended"), ""],
  cancelled: [msg("Called off"), "danger"],
  registering: [msg("Signing up"), "warning dot"],
  running: [msg("Running"), "success dot"],
  finished: [msg("Finished"), ""],
  done: [msg("Done"), "success"],
};

/** A status's name and the badge's classes (an unknown one as it is). */
export const statusLook = (status: string): [string, string] => (Object.hasOwn(STATUS, status) ? STATUS[status] : [status, ""]);

/** Running now (a boost, a sale, an open auction, a tournament under way). */
export const isLive = (s: string) => s === "live" || s === "open" || s === "running";
/** Over (ended, finished or called off). */
export const isOver = (s: string) => s === "ended" || s === "cancelled" || s === "finished";

export const minuteNow = () => Math.floor(Date.now() / 60000) * 60;
const secs = (d: Date) => Math.floor(d.getTime() / 1000);

/** A quick pick: its label, and the start and end it gives (Unix seconds). */
export type QuickPick = [label: string, range: () => [number, number]];

/** The usual starts and ends: now for a day, this weekend, the next 7 days. */
export function quickRanges(): QuickPick[] {
  const { t } = locale;
  return [
    [t("Now, for 24 hours"), () => [minuteNow(), minuteNow() + 86400]],
    [t("This weekend"), () => {
      const day = new Date().getDay();
      const from = day === 6 || day === 0 ? minuteNow() : secs(nextAt(6, 0, 0));
      return [from, secs(nextAt(1, 0, 0, new Date(from * 1000)))];
    }],
    [t("The next 7 days"), () => [minuteNow(), minuteNow() + 7 * 86400]],
  ];
}

/** When a scheduled thing starts or ends, in words. */
export function when(status: string, starts: number, ends: number, cancelled?: number | null): string {
  const { tf, ago } = locale;
  return isLive(status) ? tf("ends {when}", { when: ago(ends) })
    : status === "scheduled" || status === "coming" || status === "registering" ? tf("starts {when}", { when: ago(starts) })
      : status === "cancelled" ? tf("called off {when}", { when: ago(cancelled) })
        : tf("ended {when}", { when: ago(ends) });
}

/** The two formats of `shortDate`, per language. */
const formats = new Map<string, [Intl.DateTimeFormat, Intl.DateTimeFormat]>();

/** A date and time, short: "11 Dec, 20:00" (the year when not this one's). */
export function shortDate(s?: number | null): string {
  if (!s) return "—";
  const lang = locale.lang;
  let f = formats.get(lang);
  if (!f) {
    f = [
      new Intl.DateTimeFormat(lang, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }),
      new Intl.DateTimeFormat(lang, { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }),
    ];
    formats.set(lang, f);
  }
  const d = new Date(s * 1000);
  return (d.getFullYear() === new Date().getFullYear() ? f[0] : f[1]).format(d);
}

/** A past thing in the table of history. */
export interface PastRow {
  key: string | number;
  icon: LucideIcon;
  tone?: string;
  title: string;
  what?: string | null;
  starts: number;
  ends: number;
  status: string;
  cancelledAt?: number | null;
  by?: string | null;
}
