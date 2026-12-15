<script lang="ts">
  import { Activity, ChevronDown, ChevronUp, CircleHelp, Crown, Globe, ListOrdered, Users } from "@lucide/svelte";
  import { tick } from "svelte";
  import { locale } from "#lib/locale.svelte.ts";
  import { param, setParams } from "#lib/params.svelte.ts";
  import type { CountryRow } from "#lib/types.ts";
  import Btn from "#lib/ui/Btn.svelte";
  import Card from "#lib/ui/Card.svelte";
  import CardHead from "#lib/ui/CardHead.svelte";
  import WorldMap from "#lib/ui/charts/WorldMap.svelte";
  import WorldMapLegend from "#lib/ui/charts/WorldMapLegend.svelte";
  import { clickable } from "#lib/ui/clickable.ts";
  import DataTable from "#lib/ui/DataTable.svelte";
  import Empty from "#lib/ui/Empty.svelte";
  import Flag from "#lib/ui/Flag.svelte";
  import Kpi from "#lib/ui/Kpi.svelte";
  import Meter from "#lib/ui/Meter.svelte";
  import Segmented from "#lib/ui/Segmented.svelte";
  import { codeOf, figure, METRICS, metricNames, sumRows, type Metric } from "./countries.ts";
  import CountryPanel from "./CountryPanel.svelte";
  import ShareCell from "./ShareCell.svelte";

  /** The countries' figures: the counts, the map with the panel of the
   * country chosen, and the ranking. */
  let { rows, online }: { rows: CountryRow[]; online: number } = $props();

  /** The ranking's first rows; the rest on "Show all". */
  const FIRST = 15;
  const { t, tf, tn, fmtNum, fmtPct, countryName } = locale;
  const names = $derived(metricNames());
  let all = $state(false);
  let panel: HTMLDivElement | undefined = $state();

  // A server before 0.14.3 doesn't count the active players.
  const hasActivity = $derived(rows.some((r) => r.active_30d !== undefined));
  const metrics = $derived(METRICS.filter((m) => hasActivity || (m !== "active_30d" && m !== "active_7d")));
  const metric = $derived.by((): Metric => {
    // ?sort= is the older address's name for it.
    const asked = param("metric", param("sort", "players"));
    return metrics.find((m) => m === asked) ?? "players";
  });

  const known = $derived(rows.filter((r) => r.country));
  const blank = $derived(rows.filter((r) => !r.country));
  const none = $derived(blank.length ? sumRows(blank) : null);
  const world = $derived({ ...sumRows(rows), online });
  const ranked = $derived(
    [...known].sort((a, b) => figure(b, metric) - figure(a, metric) || b.players - a.players || countryName(a.country).localeCompare(countryName(b.country))),
  );
  const leader = $derived(figure(ranked[0], metric));
  const rankOf = (r: CountryRow) => (r.country && figure(r, metric) > 0 ? ranked.indexOf(r) + 1 : null);
  const values = $derived(Object.fromEntries(known.filter((r) => figure(r, metric) > 0).map((r) => [codeOf(r), figure(r, metric)])));
  const max = $derived(Math.max(0, ...Object.values(values)));
  const pct = (n: number, of: number) => (of > 0 ? fmtPct((n * 100) / of, 1) : "—");
  // The country with the most accounts (not one with only guests online).
  const top = $derived(known.filter((r) => r.players > 0).sort((a, b) => b.players - a.players || figure(b, "active_30d") - figure(a, "active_30d"))[0]);
  const given = $derived(world.players - (none?.players || 0));
  const countries = $derived(known.filter((r) => r.players > 0).length);
  const onlineIn = $derived(known.filter((r) => r.online > 0).length);

  // The country chosen: a code, "none" for the accounts without one.
  const key = $derived.by(() => {
    const raw = param("country");
    return raw ? (raw.toLowerCase() === "none" ? "" : raw.toUpperCase()) : null;
  });
  const chosen = $derived(key === null ? null : key === "" ? none : known.find((r) => codeOf(r) === key) || null);
  const chosenCode = $derived(chosen && key ? key : null);

  const shown = $derived.by(() => {
    const out = all ? ranked : ranked.slice(0, FIRST);
    return !all && chosen?.country && !out.includes(chosen) ? [...out, chosen] : out;
  });
  const list = $derived(none ? [...shown, none] : shown);

  async function choose(code: string | null, fromList = false) {
    await setParams({ country: code === null ? null : code === "" ? "none" : code });
    // Chosen in the ranking with the panel out of sight (a phone, a long
    // list): bring the panel into view.
    if (!fromList || code === null) return;
    await tick();
    const r = panel?.getBoundingClientRect();
    if (r && (r.bottom < 120 || r.top > window.innerHeight - 120)) panel?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  const pickMetric = (v: Metric) => setParams({ metric: v === "players" ? null : v, sort: null });
</script>

{#snippet countriesSub()}
  {tf("Profile country given by {n} of {total} accounts", { n: fmtNum(given), total: fmtNum(world.players) })}
  <span class="geo-kpi-meter"><Meter value={given} max={world.players} tone="info" label={t("Accounts with a country")} /></span>
{/snippet}

{#snippet topCountry()}
  {#if top}<span class="geo-kpi-country"><Flag code={top.country} /><span class="ellipsis">{countryName(top.country)}</span></span>{/if}
{/snippet}

<div class="kpis cols-4">
  <Kpi label={t("Countries")} value={fmtNum(countries)} icon={Globe} tone="info" sub={countriesSub} />
  <Kpi label={t("Top country")} icon={Crown} tone="accent" value={top ? topCountry : "—"}
    sub={top ? tn(top.players, "{n} account", "{n} accounts") + " · " + tf("{share} of all", { share: pct(top.players, world.players) }) : t("Nobody chose a country yet")} />
  {#if hasActivity}
    <Kpi label={t("Active in 30 days")} value={fmtNum(world.active_30d)} icon={Activity} tone="success"
      sub={tf("{share} of the accounts · {n} in 7 days", { share: pct(figure(world, "active_30d"), world.players), n: fmtNum(world.active_7d) })} />
  {:else}
    <Kpi label={t("New in 7 days")} value={fmtNum(world.new_7d)} icon={Activity} tone="success" />
  {/if}
  <Kpi label={t("Online now")} value={fmtNum(online)} icon={Users} tone="success" sub={tn(onlineIn, "in {n} country", "in {n} countries")} />
</div>

<Card class="geo-map-card">
  <CardHead title={t("World map")} sub={t("Choose a country on the map or in the ranking")} icon={Globe}>
    <div class="geo-metric">
      <Segmented name={t("Show")} value={metric} onChange={pickMetric} options={metrics.map((m) => [m, names[m]])} />
    </div>
    <!-- A phone: the same choice, in a list (five buttons don't fit). -->
    <select class="select geo-metric-select" aria-label={t("Show")} value={metric} onchange={(e) => pickMetric(e.currentTarget.value as Metric)}>
      {#each metrics as m (m)}<option value={m}>{names[m]}</option>{/each}
    </select>
  </CardHead>
  <div class="geo-map-grid">
    <div class="geo-map-col">
      <div class="geo-map-wrap">
        <WorldMap {values} label={names[metric]} selected={chosenCode} onSelect={(c) => void choose(c)}
          tip={(code) => {
            const r = known.find((x) => codeOf(x) === code);
            return r ? metrics.filter((m) => m !== metric).map((m) => ({ name: names[m], value: fmtNum(figure(r, m)) })) : [];
          }} />
        {#if !(max > 0)}
          <div class="geo-map-empty">
            <b>{metric === "online" ? t("Nobody online now") : t("Nobody yet")}</b>
            {#if metric === "online" && hasActivity}<span>{t("Choose “Active in 30 days” to see the countries of recent players.")}</span>{/if}
          </div>
        {/if}
      </div>
      <WorldMapLegend {max}>
        <span class="geo-legend-what">{names[metric]}</span>
      </WorldMapLegend>
    </div>
    <div class="geo-panel" bind:this={panel}>
      <CountryPanel row={chosen ?? world} kind={chosen ? (chosen.country ? "country" : "none") : "world"} rank={chosen ? rankOf(chosen) : null}
        count={ranked.filter((r) => figure(r, metric) > 0).length} {countries}
        {world} {metric} {metrics} {hasActivity} onClose={() => void choose(null)} />
    </div>
  </div>
</Card>

<Card>
  <CardHead title={t("Ranking")} sub={tf("By “{metric}” · choose a row to see the country", { metric: names[metric] })} icon={ListOrdered}>
    <span class="geo-count">{tn(known.length, "{n} country", "{n} countries")}</span>
  </CardHead>
  {#if list.length}
    <DataTable cards={false} class="geo-rank-table"
      headers={[
        t("Country"),
        ...metrics.map((m) => ({ label: names[m], cls: "num" + (m === metric ? " geo-on" : "") })),
        { label: t("Share"), cls: "geo-share-h", text: t("Share") },
      ]}>
      {#each list as r (r.country ? codeOf(r) : "none")}
        {@const code = r.country ? codeOf(r) : ""}
        {@const on = chosen === r}
        {@const rank = rankOf(r)}
        {@const v = figure(r, metric)}
        {@const label = r.country ? countryName(r.country) : t("Not given")}
        <tr class={["click", on && "sel", !r.country && "geo-none-row"]} aria-current={on ? "true" : undefined} {...clickable(() => void choose(on ? null : code, true))}>
          <td>
            <span class="geo-cty">
              <span class="geo-rank">{rank ?? "–"}</span>
              {#if r.country}<Flag code={r.country} />{:else}<CircleHelp class="icon geo-none-icon" aria-hidden="true" />{/if}
              <span class="ellipsis" title={r.country ? undefined : t("No country in the profile")}>{label}</span>
            </span>
          </td>
          {#each metrics as m (m)}
            <td class={["num", m === metric && "geo-on"]}>
              {#if figure(r, m)}{fmtNum(figure(r, m))}{:else}<span class="faint">0</span>{/if}
            </td>
          {/each}
          <td>
            <ShareCell value={v} max={leader} text={pct(v, figure(world, metric))} label={label + ": " + pct(v, figure(world, metric))} />
          </td>
        </tr>
      {/each}
    </DataTable>
  {:else}
    <Empty icon={Globe} title={t("Nobody yet")} text={t("Countries show up here once players choose one in their profile.")} />
  {/if}
  {#if ranked.length > FIRST}
    <div class="card-foot geo-foot">
      <Btn kind="sm ghost" icon={all ? ChevronUp : ChevronDown} label={all ? t("Show fewer") : tf("Show all {n}", { n: fmtNum(ranked.length) })} onclick={() => (all = !all)} />
    </div>
  {/if}
</Card>
