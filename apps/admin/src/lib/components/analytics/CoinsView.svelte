<script lang="ts">
  import { ArrowDownRight, ArrowUpRight, ChartColumn, Coins, LineChart as LineIcon, TrendingDown, TrendingUp, Wallet } from "@lucide/svelte";
  import type { Snippet } from "svelte";
  import { locale } from "#lib/locale.svelte.ts";
  import { healthTone, seriesKeys, seriesValue, topWithRest } from "#lib/ops.ts";
  import type { CoinAnalytics } from "#lib/types.ts";
  import AlertBox from "#lib/ui/AlertBox.svelte";
  import Card from "#lib/ui/Card.svelte";
  import CardHead from "#lib/ui/CardHead.svelte";
  import BarList, { type BarRow } from "#lib/ui/charts/BarList.svelte";
  import LineChart from "#lib/ui/charts/LineChart.svelte";
  import StackChart from "#lib/ui/charts/StackChart.svelte";
  import Empty from "#lib/ui/Empty.svelte";
  import Kpi from "#lib/ui/Kpi.svelte";
  import { healthWords, sinkName, sourceName } from "./words.ts";

  /** The coin economy over `days` days: its health, the coins in wallets,
   * made and spent day by day, and where they come from and go. */
  let { d, days }: { d: CoinAnalytics; days: number } = $props();

  const { t, tf, fmtNum, fmtPct, fmtDay, fmtDayLong } = locale;

  const src = $derived(topWithRest(seriesKeys(d.days, "by_source"), 6));
  const snk = $derived(topWithRest(seriesKeys(d.days, "by_sink"), 6));
  const labels = $derived(d.days.map((x) => fmtDay(x.day)));
  const titles = $derived(d.days.map((x) => fmtDayLong(x.day)));
  const created = $derived(d.days.reduce((a, x) => a + x.created, 0));
  const spent = $derived(d.days.reduce((a, x) => a + x.spent, 0));
  const health = $derived(healthWords(d.health));
  const every = $derived(Math.max(1, Math.ceil(d.days.length / 12)));
  const net = $derived((d.net_7d > 0 ? "+" : "") + fmtNum(d.net_7d));

  // A share in a few characters: "< 0.1 %" rather than "0 %" for a
  // sliver, "> 99.9 %" rather than "100 %" for nearly all.
  function share(v: number, of: number) {
    if (!(of > 0)) return fmtNum(v);
    const x = (v * 100) / of;
    const p = x > 0 && x < 0.1 ? "< " + fmtPct(0.1, 1) : x > 99.9 && x < 100 ? "> " + fmtPct(99.9, 1) : fmtPct(x, x < 10 || x > 99 ? 1 : 0);
    return fmtNum(v) + " · " + p;
  }
  const totals = (m: Record<string, number>, label: Snippet<[key: string]>, tone: string): BarRow[] =>
    Object.entries(m).sort((a, b) => b[1] - a[1]).map(([k, v]) => ({ key: k, label, value: v, tone }));
  /** The charts' colours, p1 to p8 and round again. */
  const palette = (k: number) => "p" + ((k % 8) + 1);
  const sumOf = (m: Record<string, number>) => Object.values(m).reduce((a, v) => a + v, 0);
</script>

{#snippet sourceLabel(k: string)}<span class="ellipsis">{sourceName(k)}</span>{/snippet}
{#snippet sinkLabel(k: string)}<span class="ellipsis">{sinkName(k)}</span>{/snippet}

<AlertBox tone={(healthTone(d.health) || "info") as "success" | "warning" | "danger" | "info"} title={tf("The economy: {verdict}", { verdict: health[0] })}
  text={health[1] + " " + tf("Last 7 days: {net} coins net, {pct} of the supply.", { net, pct: fmtPct(d.net_7d_percent, 2) })} />
<div class="kpis cols-4">
  <Kpi label={t("Coins in wallets")} value={fmtNum(d.supply)} sub={tf("{n} wallets", { n: fmtNum(d.wallets) })} icon={Wallet} tone="accent"
    spark={d.days.length > 1 ? d.days.map((x) => x.supply) : undefined} />
  <Kpi label={t("Coins made")} value={created ? "+" + fmtNum(created) : "0"} sub={tf("in {n} days", { n: days })} icon={TrendingUp} tone="success" />
  <Kpi label={t("Coins spent")} value={spent ? "−" + fmtNum(spent) : "0"} sub={tf("in {n} days", { n: days })} icon={TrendingDown} tone="danger" />
  <Kpi label={t("Net in 7 days")} value={net} sub={fmtPct(d.net_7d_percent, 2) + " " + t("of the supply")} icon={Coins} tone={healthTone(d.health)} />
</div>
<Card>
  <CardHead title={t("Coins made and spent, day by day")} icon={ChartColumn}
    sub={t("Made above the line by where they come from; spent below by where they go; the dashed line is the net")} />
  <div class="card-body">
    {#if created || spent}
      <StackChart {labels} {titles} {every}
        up={src.map((k, i) => ({ name: sourceName(k), cls: palette(i), values: d.days.map((x) => seriesValue(x, "by_source", k, src)) }))}
        down={snk.map((k, i) => ({ name: "− " + sinkName(k), cls: palette(i + 3), values: d.days.map((x) => seriesValue(x, "by_sink", k, snk)) }))}
        line={{ name: t("Net"), values: d.days.map((x) => x.net) }} />
    {:else}
      <Empty icon={Coins} title={t("No coins moved in these days")} />
    {/if}
  </div>
</Card>
<div class="grid-main-side geo-coins-grid">
  <Card>
    <CardHead title={t("Coins in wallets")} sub={t("At the end of each day")} icon={LineIcon} />
    <div class="card-body">
      <LineChart {labels} {titles} every={every * 2} values={d.days.map((x) => x.supply)} name={t("Coins in wallets")} width={640} />
    </div>
  </Card>
  <div class="stack">
    <Card>
      <CardHead title={t("Where coins come from")} sub={tf("{n} days", { n: days })} icon={ArrowUpRight} />
      <div class="card-body geo-bl">
        {#if Object.keys(d.totals.created).length}
          <BarList rows={totals(d.totals.created, sourceLabel, "success")} format={(v) => share(v, sumOf(d.totals.created))} />
        {:else}
          <Empty compact icon={Coins} title={t("None")} />
        {/if}
      </div>
    </Card>
    <Card>
      <CardHead title={t("Where coins go")} sub={tf("{n} days", { n: days })} icon={ArrowDownRight} />
      <div class="card-body geo-bl">
        {#if Object.keys(d.totals.spent).length}
          <BarList rows={totals(d.totals.spent, sinkLabel, "danger")} format={(v) => share(v, sumOf(d.totals.spent))} />
        {:else}
          <Empty compact icon={Coins} title={t("None")} />
        {/if}
      </div>
    </Card>
  </div>
</div>
