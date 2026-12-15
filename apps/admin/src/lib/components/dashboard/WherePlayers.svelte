<script lang="ts">
  import { ArrowRight, Globe, RefreshCw } from "@lucide/svelte";
  import { locale } from "#lib/locale.svelte.ts";
  import { apiQuery } from "#lib/query.svelte.ts";
  import type { CountryRow } from "#lib/types.ts";
  import Btn from "#lib/ui/Btn.svelte";
  import Card from "#lib/ui/Card.svelte";
  import CardHead from "#lib/ui/CardHead.svelte";
  import WorldMap from "#lib/ui/charts/WorldMap.svelte";
  import WorldMapLegend from "#lib/ui/charts/WorldMapLegend.svelte";
  import Empty from "#lib/ui/Empty.svelte";
  import Flag from "#lib/ui/Flag.svelte";
  import Meter from "#lib/ui/Meter.svelte";
  import Segmented from "#lib/ui/Segmented.svelte";

  /**
   * Players by country: the world shaded by the country each player chose in
   * their profile (never worked out from an address), online now, active in
   * the last 30 days or every account, with the first five countries beside.
   * The shares are of the players whose profile has a country (as the map's
   * tip counts them); those without one are said under the list.
   */
  type Measure = "online" | "active_30d" | "players";
  const MEASURES: Measure[] = ["online", "active_30d", "players"];
  const value = (c: CountryRow, k: Measure) => (k === "active_30d" ? (c.active_30d ?? 0) : c[k]) || 0;

  const { t, tn, fmtNum, fmtPct, countryName } = locale;
  const q = apiQuery<{ countries: CountryRow[]; online: number }>(() => "/analytics/countries", () => ({ refetchInterval: 60_000 }));
  let chosen = $state<Measure | null>(null);
  let selected = $state<string | null>(null);

  const rows = $derived(q.data?.countries ?? []);
  const measure = $derived<Measure>(chosen ?? (rows.some((c) => c.online > 0) ? "online" : "active_30d"));
  const names = $derived<Record<Measure, string>>({ online: t("Online now"), active_30d: t("Active in 30 days"), players: t("Accounts") });

  const known = $derived(rows.filter((c) => c.country));
  const values = $derived.by(() => {
    const out: Record<string, number> = {};
    for (const c of known) if (value(c, measure) > 0) out[c.country.toUpperCase()] = value(c, measure);
    return out;
  });
  const total = $derived(known.reduce((a, c) => a + value(c, measure), 0));
  const unknown = $derived(rows.filter((c) => !c.country).reduce((a, c) => a + value(c, measure), 0));
  const ranked = $derived(known.filter((c) => value(c, measure) > 0).sort((a, b) => value(b, measure) - value(a, measure) || b.players - a.players));
  const top = $derived(ranked.slice(0, 5));
  // A country chosen stays chosen while it has players in the measure shown.
  const sel = $derived(selected && (values[selected] ?? 0) > 0 ? selected : null);
  const pickedAt = $derived(sel ? ranked.findIndex((c) => c.country.toUpperCase() === sel) : -1);
  const extra = $derived(pickedAt >= 5 ? ranked[pickedAt] : undefined);
  const max = $derived(Math.max(0, ...Object.values(values)));
  const best = $derived(ranked[0] ? value(ranked[0], measure) : 1);

  const share = (n: number) => (total > 0 ? fmtPct((n * 100) / total, 1) : "—");
  const pick = (code: string | null) => (selected = code && code === sel ? null : code);
  const tip = (code: string) => {
    const c = known.find((r) => r.country.toUpperCase() === code);
    return c ? MEASURES.filter((k) => k !== measure).map((k) => ({ name: names[k], value: fmtNum(value(c, k)) })) : [];
  };
</script>

{#snippet line(c: CountryRow, rank: number)}
  {@const code = c.country.toUpperCase()}
  {@const v = value(c, measure)}
  <li>
    <button type="button" class={["dash-geo-row", sel === code && "on"]} aria-pressed={sel === code} onclick={() => pick(code)}>
      <span class="dash-geo-rank num">{rank}</span>
      <span class="dash-geo-name"><Flag {code} /><span class="ellipsis">{countryName(code)}</span></span>
      <span class="dash-geo-meter"><Meter value={v} max={best} label={countryName(code) + ": " + share(v)} /></span>
      <span class="dash-geo-value num">{fmtNum(v)}</span>
      <span class="dash-geo-share num">{share(v)}</span>
    </button>
  </li>
{/snippet}

<Card class="dash-geo">
  <CardHead title={t("Players by country")} sub={t("By the country in each player's profile")} icon={Globe}>
    <Segmented name={t("Show")} value={measure} onChange={(v) => (chosen = v)} options={MEASURES.map((k) => [k, names[k]])} />
  </CardHead>
  {#if !q.data}
    <div class="card-body">
      {#if q.isError}
        <div class="dash-geo-error">
          <Empty icon={Globe} title={t("The countries couldn't be loaded.")} compact />
          <Btn label={t("Try again")} kind="sm" icon={RefreshCw} onclick={() => void q.refetch()} />
        </div>
      {:else}
        <div class="skeleton wmap-loading" aria-busy="true" aria-label={t("Loading…")}></div>
      {/if}
    </div>
  {:else}
    <div class="card-body dash-geo-body">
      <div class="dash-geo-grid">
        <div class="dash-geo-map">
          <WorldMap {values} label={names[measure]} selected={sel} onSelect={pick} {tip} />
          <WorldMapLegend {max} />
        </div>
        <div class="dash-geo-side">
          <div class="dash-geo-head">
            <span>{t("Top countries")}</span>
            <span class="num">{tn(ranked.length, "{n} country", "{n} countries")}</span>
          </div>
          {#if top.length}
            <ol class="dash-geo-list">
              {#each top as c, k (c.country)}{@render line(c, k + 1)}{/each}
              {#if extra}{@render line(extra, pickedAt + 1)}{/if}
            </ol>
          {:else}
            <Empty icon={Globe} compact title={measure === "online" ? t("Nobody online") : t("Nobody yet")}
              text={measure === "online" ? t("Choose “Active in 30 days” to see the countries of those who played lately.") : null} />
          {/if}
          {#if unknown > 0}
            <div class="dash-geo-note">{tn(unknown, "{n} more has no country in the profile", "{n} more have no country in the profile")}</div>
          {/if}
          <a class="btn sm ghost dash-geo-all" href="/analytics?tab=countries">{t("All countries")}<ArrowRight class="icon" aria-hidden="true" /></a>
        </div>
      </div>
    </div>
  {/if}
</Card>
