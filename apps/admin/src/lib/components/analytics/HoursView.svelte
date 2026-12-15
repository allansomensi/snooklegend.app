<script lang="ts" module>
  /** How many of the day's hours are called out as the best. */
  const BEST = 3;
  const HOURS = Array.from({ length: 24 }, (_, h) => h);

  /** Hours of the clock as runs of hours in a row, round midnight too: 23,
   * 0 and 1 are one run. */
  function clockRuns(hours: number[]): number[][] {
    const runs: number[][] = [];
    for (const h of [...hours].sort((a, b) => a - b)) {
      const last = runs.at(-1);
      if (last && last.at(-1) === h - 1) last.push(h);
      else runs.push([h]);
    }
    const end = runs.at(-1);
    if (end && runs.length > 1 && runs[0][0] === 0 && end.at(-1) === 23) {
      runs.pop();
      runs[0] = [...end, ...runs[0]];
    }
    return runs;
  }
</script>

<script lang="ts">
  import { CalendarDays, Clock, Flame, Grid3x3, Moon, Sunrise } from "@lucide/svelte";
  import { locale } from "#lib/locale.svelte.ts";
  import { heatLevel, offsetLabel, weekOrder, weekStartOf } from "#lib/ops.ts";
  import type { PeakHours } from "#lib/types.ts";
  import Card from "#lib/ui/Card.svelte";
  import CardHead from "#lib/ui/CardHead.svelte";
  import BarList from "#lib/ui/charts/BarList.svelte";
  import Chart from "#lib/ui/charts/Chart.svelte";
  import Heatmap from "#lib/ui/charts/Heatmap.svelte";
  import Empty from "#lib/ui/Empty.svelte";
  import Kpi from "#lib/ui/Kpi.svelte";

  /** Who is online by weekday and hour: the average (`show` "avg") or the
   * most at once ("max"), `measure` in words; the busiest and quietest
   * times, the best hours, a grid of the week and a chart of each. */
  let { d, show, measure }: { d: PeakHours; show: "avg" | "max"; measure: string } = $props();

  const { t, tf } = locale;
  const weekday = (wd: number, style: "short" | "long" = "short") =>
    new Intl.DateTimeFormat(locale.lang, { weekday: style, timeZone: "UTC" }).format(new Date(Date.UTC(2026, 10, 1 + wd)));
  const dec = (v: number) => new Intl.NumberFormat(locale.lang, { maximumFractionDigits: 1 }).format(v);
  const hour = (h: number) => String(h).padStart(2, "0") + "h";
  const span = (h: number) => hour(h) + "–" + hour((h + 1) % 24);

  const cell = $derived(new Map(d.cells.map((c) => [c.weekday * 24 + c.hour, c])));
  const v = (wd: number, h: number) => cell.get(wd * 24 + h)?.[show] || 0;
  const max = $derived(Math.max(0, ...d.cells.map((c) => c[show])));
  // The cells with samples (every cell, should a server not say).
  const sampled = $derived(d.cells.some((c) => c.samples) ? d.cells.filter((c) => c.samples) : d.cells);
  const peak = $derived(sampled.reduce((a, c) => (c[show] > a[show] ? c : a)));
  const quiet = $derived(sampled.reduce((a, c) => (c[show] < a[show] ? c : a)));
  const days = $derived(weekOrder(weekStartOf(locale.lang)));
  // Each hour over the week, and each day over its hours: the average of
  // the averages, or the most of the most.
  const agg = (xs: number[]) => (show === "avg" ? xs.reduce((a, x) => a + x, 0) / (xs.length || 1) : Math.max(0, ...xs));
  const byHour = $derived(HOURS.map((h) => agg(days.map((wd) => v(wd, h)))));
  const byDay = $derived(days.map((wd) => ({ wd, n: agg(HOURS.map((h) => v(wd, h))) })));
  const best = $derived(HOURS.filter((h) => byHour[h] > 0).sort((a, b) => byHour[b] - byHour[a] || a - b).slice(0, BEST));
  const bestDay = $derived(byDay.reduce((a, x) => (x.n > a.n ? x : a)));
  // The best hours as spans of the clock: 23h, 00h and 01h are "23h–02h".
  const bestText = $derived(clockRuns(best).map((r) => (r.length > 1 ? hour(r[0]) + "–" + hour(((r.at(-1) ?? 0) + 1) % 24) : span(r[0]))).join(" · "));
  const figure = (n: number) => (show === "avg" ? tf("{n} online on average", { n: dec(n) }) : tf("{n} online at once", { n: dec(n) }));
</script>

{#snippet peakValue()}<span class="geo-cap">{weekday(peak.weekday) + " " + hour(peak.hour)}</span>{/snippet}
{#snippet dayValue()}<span class="geo-cap">{weekday(bestDay.wd, "long")}</span>{/snippet}
{#snippet quietValue()}<span class="geo-cap">{weekday(quiet.weekday) + " " + hour(quiet.hour)}</span>{/snippet}
{#snippet dayLabel(key: string)}
  <span class={["geo-cap", Number(key) === bestDay.wd && "geo-strong"]}>{weekday(Number(key), "long")}</span>
{/snippet}

{#if !(max > 0)}
  <Card>
    <Empty icon={Clock} title={t("No samples yet")} text={t("The server counts who is online every minute: the first hour shows up shortly.")} />
  </Card>
{:else}
  <div class="kpis cols-4">
    <Kpi label={t("Busiest time")} value={peakValue} sub={figure(peak[show])} icon={Flame} tone="accent" />
    <Kpi label={t("Best hours of the day")} value={bestText || "—"} sub={t("Across the whole week")} icon={Sunrise} tone="success" />
    <Kpi label={t("Busiest day")} value={dayValue} sub={figure(bestDay.n)} icon={CalendarDays} tone="info" />
    <Kpi label={t("Quietest time")} value={quietValue} sub={figure(quiet[show]) + " · " + t("a good time for maintenance")} icon={Moon} />
  </div>

  <Card>
    <CardHead title={t("Players online by weekday and hour")} sub={tf("{zone} · sampled every minute, by the hour", { zone: offsetLabel(d.utc_offset_minutes) }) + " · " + measure} icon={Grid3x3} />
    <div class="card-body stack tight">
      <Heatmap label={t("Players online by weekday and hour")}
        rows={days.map((wd) => ({ key: wd, label: weekday(wd) }))}
        cols={HOURS.map((h) => ({ key: h, label: String(h).padStart(2, "0") }))}
        value={(wd, h) => (v(wd, h) ? (v(wd, h) >= 10 ? String(Math.round(v(wd, h))) : dec(v(wd, h))) : "")}
        level={(wd, h) => heatLevel(v(wd, h), max)}
        tip={(wd, h) => {
          const c = cell.get(wd * 24 + h);
          return weekday(wd, "long") + " " + span(h) + "\n" + tf("average {avg} · most {max}", { avg: dec(c?.avg || 0), max: String(c?.max || 0) });
        }} />
      <div class="geo-heat-foot">
        <span class="geo-heat-legend" aria-hidden="true">
          {t("fewer")}
          {#each [1, 2, 3, 4, 5] as l (l)}<i class={"l" + l}></i>{/each}
          {t("more")}
        </span>
        <span>{tf("Strongest shade: {n} online", { n: dec(max) })}</span>
        <span class="geo-heat-hint">{t("Point at a cell for its average and its most")}</span>
      </div>
    </div>
  </Card>

  <div class="grid-main-side geo-hours-grid">
    <Card>
      <CardHead title={t("By hour of the day")} sub={measure} icon={Clock} />
      <div class="card-body">
        <Chart labels={HOURS.map((h) => String(h).padStart(2, "0"))} titles={HOURS.map(span)} every={3} height={190} width={640}
          bars={{
            values: byHour, name: measure, cls: "geo-c-dim",
            classes: HOURS.map((h) => (best.includes(h) ? "c-accent" : "geo-c-dim")),
            keys: [[t("Best hours"), "c-accent"], [t("Other hours"), "geo-c-dim"]],
            format: dec,
          }} />
      </div>
    </Card>
    <Card>
      <CardHead title={t("By weekday")} sub={measure + " · " + t("the busiest in gold")} icon={CalendarDays} />
      <div class="card-body">
        <BarList format={dec} rows={byDay.map(({ wd, n }) => ({ key: String(wd), value: n, tone: wd === bestDay.wd ? "" : "geo-dim", label: dayLabel }))} />
      </div>
    </Card>
  </div>
{/if}
