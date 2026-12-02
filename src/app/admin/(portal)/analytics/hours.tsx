"use client";

import { CalendarDays, Clock, Flame, Grid3x3, Moon, Sunrise } from "lucide-react";
import { useLocale } from "@/admin/components/providers/locale";
import { Card, CardHead, Empty, Kpi, Segmented, Updated } from "@/admin/components/ui/bits";
import { BarList, Chart, Heatmap } from "@/admin/components/ui/charts";
import { Loaded, updatedAt } from "@/admin/components/ui/loaded";
import { useApi, useQueryParams } from "@/admin/lib/hooks";
import { ZONES, browserZone, heatLevel, offsetLabel, weekOrder, weekStartOf, zoneOffset } from "@/admin/lib/ops";
import type { PeakHours } from "@/admin/lib/types";
import { TabHead } from "./parts";

/** How many of the day's hours are called out as the best. */
const BEST = 3;

/** When players play: who is online by weekday and hour (the server counts
 * them every minute), in the time zone chosen, with the busiest and the
 * quietest times called out. */
export function HoursTab() {
  const { t, tf, lang } = useLocale();
  const { get, set } = useQueryParams();
  const mine = browserZone();
  const zone = get("tz", mine);
  const weeks = Number(get("weeks", "4")) || 4;
  const show = (get("show", "avg") === "max" ? "max" : "avg") as "avg" | "max";
  const offset = zoneOffset(zone);
  const q = useApi<PeakHours>("/analytics/hours?" + new URLSearchParams({ weeks: String(weeks), tz: String(offset) }));
  const zones = [mine, ...ZONES.filter((z) => z !== mine)];
  const weekday = (d: number, style: "short" | "long" = "short") =>
    new Intl.DateTimeFormat(lang, { weekday: style, timeZone: "UTC" }).format(new Date(Date.UTC(2026, 10, 1 + d)));
  const dec = (v: number) => new Intl.NumberFormat(lang, { maximumFractionDigits: 1 }).format(v);
  const hour = (h: number) => String(h).padStart(2, "0") + "h";
  const measure = show === "avg" ? t("Average online") : t("Most at once");
  return (
    <div className="stack">
      <TabHead title={t("When players play")} sub={t("Players online by weekday and hour, sampled every minute")}>
        {q.data ? <Updated at={updatedAt(q)} onRefresh={() => void q.refetch()} /> : null}
      </TabHead>
      <div className="toolbar geo-toolbar">
        <select className="select" aria-label={t("Time zone")} value={zone} onChange={(e) => set({ tz: e.target.value === mine ? null : e.target.value })}>
          {zones.map((z) => <option key={z} value={z}>{z.replace(/_/g, " ") + " (" + offsetLabel(zoneOffset(z)) + ")" + (z === mine ? " · " + t("yours") : "")}</option>)}
        </select>
        <Segmented<string> name={t("Weeks")} value={String(weeks)} onChange={(v) => set({ weeks: v === "4" ? null : v })}
          options={[["1", t("Last week")], ["4", tf("{n} weeks", { n: 4 })], ["12", tf("{n} weeks", { n: 12 })], ["52", t("A year")]]} />
        <Segmented<string> name={t("Show")} value={show} onChange={(v) => set({ show: v === "avg" ? null : v })} options={[["avg", t("Average online")], ["max", t("Most at once")]]} />
      </div>
      <Loaded queries={[q]}>
        {(d) => {
          const cell = new Map(d.cells.map((c) => [c.weekday * 24 + c.hour, c]));
          const v = (wd: number, h: number) => cell.get(wd * 24 + h)?.[show] || 0;
          const max = Math.max(0, ...d.cells.map((c) => c[show]));
          if (!(max > 0)) {
            return (
              <Card>
                <Empty icon={Clock} title={t("No samples yet")} text={t("The server counts who is online every minute: the first hour shows up shortly.")} />
              </Card>
            );
          }
          // The cells with samples (every cell, should a server not say).
          const sampled = d.cells.some((c) => c.samples) ? d.cells.filter((c) => c.samples) : d.cells;
          const peak = sampled.reduce((a, c) => (c[show] > a[show] ? c : a), sampled[0]);
          const quiet = sampled.reduce((a, c) => (c[show] < a[show] ? c : a), sampled[0]);
          const days = weekOrder(weekStartOf(lang));
          const hours = Array.from({ length: 24 }, (_, h) => h);
          // Each hour over the week, and each day over its hours: the
          // average of the averages, or the most of the most.
          const agg = (xs: number[]) => (show === "avg" ? xs.reduce((a, x) => a + x, 0) / (xs.length || 1) : Math.max(0, ...xs));
          const byHour = hours.map((h) => agg(days.map((wd) => v(wd, h))));
          const byDay = days.map((wd) => ({ wd, n: agg(hours.map((h) => v(wd, h))) }));
          const best = [...hours].filter((h) => byHour[h] > 0).sort((a, b) => byHour[b] - byHour[a] || a - b).slice(0, BEST);
          const bestDay = byDay.reduce((a, x) => (x.n > a.n ? x : a), byDay[0]);
          const span = (h: number) => hour(h) + "–" + hour((h + 1) % 24);
          // The best hours as spans of the clock: 23h, 00h and 01h are "23h–02h".
          const runs: number[][] = [];
          for (const h of [...best].sort((a, b) => a - b)) {
            const last = runs[runs.length - 1];
            if (last && last[last.length - 1] === h - 1) last.push(h);
            else runs.push([h]);
          }
          if (runs.length > 1 && runs[0][0] === 0 && runs[runs.length - 1].at(-1) === 23) runs[0] = [...(runs.pop() || []), ...runs[0]];
          const bestText = runs.map((r) => (r.length > 1 ? hour(r[0]) + "–" + hour(((r.at(-1) ?? 0) + 1) % 24) : span(r[0]))).join(" · ");
          const figure = (n: number) => (show === "avg" ? tf("{n} online on average", { n: dec(n) }) : tf("{n} online at once", { n: dec(n) }));
          return (
            <>
              <div className="kpis cols-4">
                <Kpi label={t("Busiest time")} value={<span className="geo-cap">{weekday(peak.weekday) + " " + hour(peak.hour)}</span>} sub={figure(peak[show])} icon={Flame} tone="accent" />
                <Kpi label={t("Best hours of the day")} value={bestText || "—"}
                  sub={t("Across the whole week")} icon={Sunrise} tone="success" />
                <Kpi label={t("Busiest day")} value={<span className="geo-cap">{weekday(bestDay.wd, "long")}</span>} sub={figure(bestDay.n)} icon={CalendarDays} tone="info" />
                <Kpi label={t("Quietest time")} value={<span className="geo-cap">{weekday(quiet.weekday) + " " + hour(quiet.hour)}</span>} sub={figure(quiet[show]) + " · " + t("a good time for maintenance")}
                  icon={Moon} />
              </div>

              <Card>
                <CardHead title={t("Players online by weekday and hour")} sub={tf("{zone} · sampled every minute, by the hour", { zone: offsetLabel(d.utc_offset_minutes) }) + " · " + measure} icon={Grid3x3} />
                <div className="card-body stack tight">
                  <Heatmap label={t("Players online by weekday and hour")}
                    rows={days.map((wd) => ({ key: wd, label: weekday(wd) }))}
                    cols={hours.map((h) => ({ key: h, label: String(h).padStart(2, "0") }))}
                    value={(wd, h) => (v(wd, h) ? (v(wd, h) >= 10 ? String(Math.round(v(wd, h))) : dec(v(wd, h))) : "")}
                    level={(wd, h) => heatLevel(v(wd, h), max)}
                    tip={(wd, h) => {
                      const c = cell.get(wd * 24 + h);
                      return weekday(wd, "long") + " " + span(h) + "\n" + tf("average {avg} · most {max}", { avg: dec(c?.avg || 0), max: String(c?.max || 0) });
                    }} />
                  <div className="geo-heat-foot">
                    <span className="geo-heat-legend" aria-hidden>
                      {t("fewer")}
                      {[1, 2, 3, 4, 5].map((l) => <i key={l} className={"l" + l} />)}
                      {t("more")}
                    </span>
                    <span>{tf("Strongest shade: {n} online", { n: dec(max) })}</span>
                    <span className="geo-heat-hint">{t("Point at a cell for its average and its most")}</span>
                  </div>
                </div>
              </Card>

              <div className="grid-main-side geo-hours-grid">
                <Card>
                  <CardHead title={t("By hour of the day")} sub={measure} icon={Clock} />
                  <div className="card-body">
                    <Chart labels={hours.map((h) => String(h).padStart(2, "0"))} titles={hours.map(span)} every={3} height={190} width={640}
                      bars={{
                        values: byHour, name: measure, cls: "geo-c-dim",
                        classes: hours.map((h) => (best.includes(h) ? "c-accent" : "geo-c-dim")),
                        keys: [[t("Best hours"), "c-accent"], [t("Other hours"), "geo-c-dim"]],
                        format: dec,
                      }} />
                  </div>
                </Card>
                <Card>
                  <CardHead title={t("By weekday")} sub={measure + " · " + t("the busiest in gold")} icon={CalendarDays} />
                  <div className="card-body">
                    <BarList format={dec} rows={byDay.map(({ wd, n }) => ({
                      key: String(wd), value: n, tone: wd === bestDay.wd ? "" : "geo-dim",
                      label: <span className={"geo-cap" + (wd === bestDay.wd ? " geo-strong" : "")}>{weekday(wd, "long")}</span>,
                    }))} />
                  </div>
                </Card>
              </div>
            </>
          );
        }}
      </Loaded>
    </div>
  );
}
