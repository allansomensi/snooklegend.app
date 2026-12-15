<script lang="ts">
  import { CircleHelp, Globe, X } from "@lucide/svelte";
  import PlatformDonut from "#lib/components/platform/PlatformDonut.svelte";
  import { locale } from "#lib/locale.svelte.ts";
  import type { CountryRow } from "#lib/types.ts";
  import Btn from "#lib/ui/Btn.svelte";
  import Flag from "#lib/ui/Flag.svelte";
  import Meter from "#lib/ui/Meter.svelte";
  import { figure, metricNames, type Metric } from "./countries.ts";

  /** The figures of the country chosen (or of every country, or of the
   * accounts with none): its five numbers, its share, how many still play,
   * and what the players active in 30 days play on. */
  let { row, kind, rank, count, countries, world, metric, metrics, hasActivity, onClose }: {
    row: CountryRow;
    kind: "world" | "country" | "none";
    rank: number | null;
    count: number;
    countries: number;
    world: CountryRow;
    metric: Metric;
    metrics: Metric[];
    hasActivity: boolean;
    onClose: () => void;
  } = $props();

  const { t, tf, fmtNum, fmtPct, countryName } = locale;
  const names = $derived(metricNames());
  const pct = (n: number, of: number) => (of > 0 ? fmtPct((n * 100) / of, 1) : "—");
  const active = $derived(figure(row, "active_30d"));
  const title = $derived(kind === "world" ? t("All countries") : kind === "none" ? t("Not given") : countryName(row.country));
  const sub = $derived(
    kind === "world"
      ? tf("{n} countries · by profile country", { n: fmtNum(countries) })
      : kind === "none"
        ? t("No country in the profile")
        : rank
          ? tf("#{rank} of {count}", { rank, count }) + " · " + names[metric]
          : names[metric] + ": 0",
  );
</script>

<div class="geo-panel-inner">
  <div class="geo-panel-head">
    <span class={["geo-panel-mark", kind === "country" && "flag"]} aria-hidden="true">
      {#if kind === "country"}<Flag code={row.country} />{:else if kind === "none"}<CircleHelp class="icon" />{:else}<Globe class="icon" />{/if}
    </span>
    <div class="geo-panel-title" aria-live="polite">
      <h3 class="ellipsis">{title}</h3>
      <div class="geo-panel-sub">{sub}</div>
    </div>
    {#if kind !== "world"}<Btn label={t("Back to all countries")} icon={X} iconOnly kind="sm ghost" onclick={onClose} />{/if}
  </div>

  <div class="geo-figs">
    {#each metrics as m (m)}
      <div class={["geo-fig", m === metric && "on"]}>
        <b>{fmtNum(figure(row, m))}</b>
        <span>{names[m]}</span>
      </div>
    {/each}
    <div class="geo-fig">
      <b>{kind === "world" ? fmtNum(countries) : pct(row.players, world.players)}</b>
      <span>{kind === "world" ? t("Countries") : t("Of all accounts")}</span>
    </div>
  </div>

  {#if hasActivity}
    <div class="geo-ratio">
      <div class="geo-ratio-top">
        <span>{t("Played in the last 30 days")}</span>
        <b>{pct(active, row.players)}</b>
      </div>
      <Meter value={active} max={row.players} tone="success" label={t("Played in the last 30 days")} />
      <div class="geo-ratio-sub">
        {row.players === 1
          ? tf("{n} of {total} account", { n: fmtNum(active), total: fmtNum(row.players) })
          : tf("{n} of {total} accounts", { n: fmtNum(active), total: fmtNum(row.players) })}
      </div>
    </div>
    <div class="geo-panel-section">
      <div class="geo-panel-label">{t("What the players active in 30 days play on")}</div>
      {#if active > 0}<PlatformDonut counts={row.platforms} totalLabel={t("active")} />{:else}<span class="faint">{t("Nobody played in the last 30 days")}</span>{/if}
    </div>
  {/if}
</div>
