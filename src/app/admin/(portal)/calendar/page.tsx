"use client";

import { CalendarDays, CalendarRange, ChevronLeft, ChevronRight, Gavel, Percent, Star, TriangleAlert, Trophy, Wrench, Zap, type LucideIcon } from "lucide-react";
import Link from "@/admin/components/link";
import type { CSSProperties } from "react";
import { OpsIcon, StatusBadge, useShortDate } from "@/admin/components/ops/schedule";
import { useLocale } from "@/admin/components/providers/locale";
import { AlertBox, Btn, Card, Empty, PageHead, Segmented, Updated } from "@/admin/components/ui/bits";
import { Loaded, updatedAt } from "@/admin/components/ui/loaded";
import { msg } from "@/admin/i18n";
import { PHONE, useApi, useMediaQuery, useQueryParams } from "@/admin/lib/hooks";
import { clashes, dayStart, itemKey, itemsOnDay, monthGrid, weekOrder, weekStartOf, type Clash } from "@/admin/lib/ops";
import type { CalendarItem, CalendarKind, CalendarRange as Range } from "@/admin/lib/types";
import "@/admin/styles/ops.css";

/** Each kind: its name, icon, colour (what it is: boosts green, tournaments
 * blue, the shop's sales gold, maintenance red…) and page. */
const KINDS: Record<CalendarKind, [string, LucideIcon, string, string]> = {
  event: [msg("Boosts"), Zap, "k-event", "/admin/events"],
  tournament: [msg("Tournaments"), Trophy, "k-tournament", "/admin/tournaments"],
  weekly_cup: [msg("The weekly cup"), Trophy, "k-cup", "/admin/tournaments"],
  promotion: [msg("Promotions"), Percent, "k-promotion", "/admin/promotions"],
  maintenance: [msg("Maintenance"), Wrench, "k-maintenance", "/admin/maintenance"],
  auction: [msg("Auctions"), Gavel, "k-auction", "/admin/auctions"],
  vip_item: [msg("VIP's item of the month"), Star, "k-vip", "/admin/settings#group-economy"],
};
const ALL = Object.keys(KINDS) as CalendarKind[];
const kindOf = (k: string): [string, LucideIcon, string, string] => KINDS[k as CalendarKind] || [k, CalendarDays, "", "/admin/calendar"];

const monthKey = (d: Date) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0");
/** The local day after `d`, at midnight. */
const nextDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1);

/** Everything scheduled in one place: events, tournaments, the weekly cup,
 * promotions, maintenance, auctions and VIP's items, by month or as a list,
 * with what clashes. */
export default function CalendarPage() {
  const { t, lang } = useLocale();
  const { get, set } = useQueryParams();
  // A month's grid is small on a phone: the list first there.
  const usual = useMediaQuery(PHONE) ? "agenda" : "month";
  const view = get("view", usual);
  const m = get("month").match(/^(\d{4})-(\d{2})$/);
  const today = new Date();
  const year = m ? Number(m[1]) : today.getFullYear();
  const month = m ? Number(m[2]) - 1 : today.getMonth();
  const hidden = new Set(get("hide").split(",").filter(Boolean));
  const weekStart = weekStartOf(lang);
  const grid = monthGrid(year, month, weekStart);
  // The month's page, or the agenda's 8 weeks from a day ago.
  const from = view === "agenda" ? dayStart(today) - 86400 : dayStart(grid[0]);
  const to = view === "agenda" ? from + 57 * 86400 : dayStart(grid[grid.length - 1]) + 86400;
  const q = useApi<Range>("/calendar?" + new URLSearchParams({ from: String(from), to: String(to) }), { refetchInterval: 60000, placeholderData: (p) => p });
  const shift = (n: number) => set({ month: monthKey(new Date(year, month + n, 1)) === monthKey(today) ? null : monthKey(new Date(year, month + n, 1)) });
  const title = new Intl.DateTimeFormat(lang, { month: "long", year: "numeric" }).format(new Date(year, month, 1));
  const thisMonth = year === today.getFullYear() && month === today.getMonth();
  const counts = new Map<string, number>();
  for (const i of q.data?.items || []) counts.set(i.kind, (counts.get(i.kind) || 0) + 1);
  return (
    <div>
      <PageHead title={t("Calendar")} sub={t("Everything scheduled, to avoid clashes")}>
        <Updated at={updatedAt(q)} onRefresh={() => void q.refetch()} />
        <Segmented<string> name={t("View")} value={view} onChange={(v) => set({ view: v === usual ? null : v })}
          options={[["month", t("Month")], ["agenda", t("Agenda")]]} />
      </PageHead>
      <div className="ops-kinds ops-lead" role="group" aria-label={t("Show")}>
        {ALL.map((k) => {
          const [label, , cls] = KINDS[k];
          const on = !hidden.has(k);
          const n = counts.get(k) || 0;
          return (
            <button key={k} type="button" role="checkbox" aria-checked={on} className={"ops-kind " + cls + (on ? " on" : "")}
              title={on ? t("Shown: click to hide") : t("Hidden: click to show")}
              onClick={() => {
                const next = new Set(hidden);
                if (on) next.add(k);
                else next.delete(k);
                set({ hide: [...next].join(",") });
              }}>
              <i className="ops-swatch" aria-hidden />
              {t(label)}
              {n ? <span className="ops-kind-n">{n}</span> : null}
            </button>
          );
        })}
      </div>
      <Loaded queries={[q]}>
        {(d) => {
          const items = d.items.filter((i) => !hidden.has(i.kind));
          const found = clashes(items);
          const clashing = new Set(found.flatMap((c) => [itemKey(c.a), itemKey(c.b)]));
          return (
            <div className="stack">
              {found.length ? <Clashes list={found} /> : null}
              {view === "agenda" ? <Agenda items={items} clashing={clashing} now={d.now} /> : (
                <Card>
                  <div className="ops-cal-bar-tools">
                    <div className="ops-cal-nav">
                      <Btn label={t("Previous month")} kind="sm" icon={ChevronLeft} iconOnly onClick={() => shift(-1)} />
                      <h2 aria-live="polite">{title.charAt(0).toUpperCase() + title.slice(1)}</h2>
                      <Btn label={t("Next month")} kind="sm" icon={ChevronRight} iconOnly onClick={() => shift(1)} />
                      <Btn label={t("Today")} kind="sm" disabled={thisMonth} onClick={() => set({ month: null })} />
                    </div>
                    <div className="ops-cal-note" aria-hidden>
                      <span><i className="ops-today-dot">{today.getDate()}</i>{t("Today")}</span>
                      <span><i className="ops-live-key" />{t("Running now")}</span>
                      <span><i className="ops-clash-key" />{t("Clash")}</span>
                      <span className="ops-off-key">{t("Called off")}</span>
                    </div>
                  </div>
                  <MonthView grid={grid} month={month} items={items} clashing={clashing} weekStart={weekStart} onMore={() => set({ view: "agenda" })} />
                </Card>
              )}
            </div>
          );
        }}
      </Loaded>
    </div>
  );
}

function Clashes({ list }: { list: Clash[] }) {
  const { t, tf, tn } = useLocale();
  const short = useShortDate();
  return (
    <AlertBox tone="warning" title={tn(list.length, "{n} clash", "{n} clashes")}
      text={
        <ul className="ops-clash-list">
          {list.slice(0, 8).map((c, k) => (
            <li key={k}>
              <span className="faint">{c.why === "maintenance" ? t("During a maintenance:") : t("At the same time:")}</span> <b>{c.a.title}</b> × <b>{c.b.title}</b>
              <span className="faint num"> · {short(Math.max(c.a.starts_at, c.b.starts_at))}</span>
            </li>
          ))}
          {list.length > 8 ? <li>{tf("and {n} more", { n: list.length - 8 })}</li> : null}
        </ul>
      } />
  );
}

/** A thing's bar in a week: its first and last day (0–6), its lane. */
interface Bar {
  i: CalendarItem;
  a: number;
  b: number;
  lane: number;
}

/** The lanes a week's things take: each on the first lane free on all its days. */
function weekBars(items: CalendarItem[], week: Date[]): Bar[] {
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
const LANES = 4;

function MonthView({ grid, month, items, clashing, weekStart, onMore }: {
  grid: Date[]; month: number; items: CalendarItem[]; clashing: Set<string>; weekStart: number; onMore: () => void;
}) {
  const { t, tf, tn, lang, fmtClock, fmtDate } = useLocale();
  const today = dayStart(new Date());
  const weekday = (d: number) => new Intl.DateTimeFormat(lang, { weekday: "short", timeZone: "UTC" }).format(new Date(Date.UTC(2026, 10, 1 + d)));
  const dayName = new Intl.DateTimeFormat(lang, { weekday: "long", day: "numeric", month: "long" });
  const weeks = Array.from({ length: grid.length / 7 }, (_, k) => grid.slice(k * 7, k * 7 + 7));
  return (
    <div className="ops-month">
      <div className="ops-month-head" aria-hidden>
        {weekOrder(weekStart).map((d) => <div key={d}>{weekday(d)}</div>)}
      </div>
      {weeks.map((week) => {
        const bars = weekBars(items, week);
        const shown = bars.filter((x) => x.lane < LANES);
        const lanes = Math.min(LANES, Math.max(0, ...bars.map((x) => x.lane + 1)));
        return (
          <div key={week[0].toISOString()} className="ops-week" style={{ "--lanes": Math.max(1, lanes) } as CSSProperties}>
            {week.map((d, k) => {
              const out = d.getMonth() !== month;
              const isToday = dayStart(d) === today;
              const n = itemsOnDay(items, d).length;
              const wd = d.getDay();
              return (
                <div key={k} className={"ops-day" + (out ? " out" : "") + (isToday ? " today" : "") + (wd === 0 || wd === 6 ? " weekend" : "")}
                  style={{ gridColumn: k + 1 }}>
                  <span className="ops-date" aria-hidden>{d.getDate()}</span>
                  <span className="sr-only">{dayName.format(d) + (isToday ? " · " + t("Today") : "") + " · " + tn(n, "{n} thing", "{n} things")}</span>
                </div>
              );
            })}
            {shown.map(({ i, a, b, lane }) => {
              const [label, Icon, cls, href] = kindOf(i.kind);
              const clash = clashing.has(itemKey(i));
              const startsHere = i.starts_at >= dayStart(week[a]);
              const endsHere = i.ends_at <= dayStart(nextDay(week[b]));
              const tip = [t(label), i.title, fmtDate(i.starts_at) + " → " + fmtDate(i.ends_at), clash ? t("Clashes with something else") : ""].filter(Boolean).join("\n");
              return (
                <Link key={itemKey(i)} href={href} title={tip}
                  className={["ops-bar-item", cls, startsHere ? "" : "cont-l", endsHere ? "" : "cont-r", i.status === "cancelled" ? "off" : "", clash ? "clash" : "", i.status === "live" || i.status === "started" ? "live" : ""].filter(Boolean).join(" ")}
                  style={{ gridColumn: `${a + 1} / ${b + 2}`, gridRow: lane + 2 }}>
                  {clash ? <TriangleAlert className="icon" aria-hidden /> : <Icon className="icon" aria-hidden />}
                  {startsHere && i.kind !== "vip_item" ? <span className="ops-bar-time">{fmtClock(i.starts_at)}</span> : null}
                  <span className="ellipsis">{i.title}</span>
                </Link>
              );
            })}
            {week.map((d, k) => {
              const hiddenHere = bars.filter((x) => x.lane >= LANES && x.a <= k && x.b >= k);
              return hiddenHere.length ? (
                <button key={"more" + k} type="button" className="ops-more" style={{ gridColumn: k + 1, gridRow: LANES + 2 }} onClick={onMore}
                  title={hiddenHere.map((x) => x.i.title).join("\n")} aria-label={tf("{n} more on {day}: see the agenda", { n: hiddenHere.length, day: dayName.format(d) })}>
                  {tn(hiddenHere.length, "+{n} more", "+{n} more")}
                </button>
              ) : null;
            })}
          </div>
        );
      })}
    </div>
  );
}

function Agenda({ items, clashing, now }: { items: CalendarItem[]; clashing: Set<string>; now: number }) {
  const { t, lang, ago, fmtClock, fmtDate, fmtDateOnly } = useLocale();
  const short = useShortDate();
  const list = items.filter((i) => i.ends_at > now - 86400).sort((a, b) => a.starts_at - b.starts_at);
  const todayStart = dayStart(new Date(now * 1000));
  const byDay = new Map<number, CalendarItem[]>();
  for (const i of list) {
    // What started before today shows under today.
    const k = dayStart(new Date(Math.max(i.starts_at, todayStart) * 1000));
    byDay.set(k, [...(byDay.get(k) || []), i]);
  }
  if (!list.length) return <Card><Empty icon={CalendarRange} title={t("Nothing scheduled")} text={t("The next eight weeks are free.")} /></Card>;
  const wd = new Intl.DateTimeFormat(lang, { weekday: "short" });
  const mo = new Intl.DateTimeFormat(lang, { month: "short" });
  const full = new Intl.DateTimeFormat(lang, { weekday: "long", day: "numeric", month: "long" });
  return (
    <Card>
      <div className="ops-agenda">
        {[...byDay.entries()].map(([k, day]) => {
          const date = new Date(k * 1000);
          const isToday = k === todayStart;
          return (
            <section key={k} className={"ops-ag-day" + (isToday ? " today" : "")} aria-label={full.format(date)}>
              <div className="ops-ag-date" aria-hidden>
                <b>{date.getDate()}</b>
                <span>{isToday ? <span className="ops-ag-today">{t("Today")}</span> : wd.format(date)}</span>
                <span>{mo.format(date)}</span>
              </div>
              <div className="ops-ag-items">
                {day.map((i) => {
                  const [label, Icon, cls, href] = kindOf(i.kind);
                  const clash = clashing.has(itemKey(i));
                  const sameDay = dayStart(new Date(i.starts_at * 1000)) === dayStart(new Date(Math.max(i.starts_at, i.ends_at - 1) * 1000));
                  return (
                    <Link key={itemKey(i)} href={href} className={"ops-ag-item " + cls + (i.status === "cancelled" ? " off" : "")} title={fmtDate(i.starts_at) + " → " + fmtDate(i.ends_at)}>
                      <span className="ops-ag-k" aria-hidden />
                      <OpsIcon icon={Icon} size="sm" />
                      <div className="ops-ag-main">
                        <span className="ops-ag-title">
                          <b>{i.title}</b>
                          <span className="ops-kind-label">{t(label)}</span>
                          {clash ? <span className="badge warning"><TriangleAlert className="icon" aria-hidden />{t("Clash")}</span> : null}
                        </span>
                        <span className="ops-ag-sub">
                          {i.kind === "vip_item" ? fmtDateOnly(i.starts_at) + " → " + fmtDateOnly(i.ends_at - 1)
                            : sameDay ? fmtClock(i.starts_at) + " – " + fmtClock(i.ends_at) : short(i.starts_at) + " → " + short(i.ends_at)}
                        </span>
                      </div>
                      <span className="ops-ag-side">
                        <StatusBadge status={i.status} />
                        <span>{ago(i.starts_at > now ? i.starts_at : i.ends_at)}</span>
                      </span>
                    </Link>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
      <div className="card-foot ops-ag-foot">
        <span className="hint">{t("The next eight weeks, and what ended in the last day.")}</span>
      </div>
    </Card>
  );
}
