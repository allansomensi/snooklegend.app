<script lang="ts">
  import { locale } from "#lib/locale.svelte.ts";
  import { browserZone, offsetLabel, ZONES, zoneOffset } from "#lib/ops.ts";
  import { param, setParams } from "#lib/params.svelte.ts";
  import { apiQuery } from "#lib/query.svelte.ts";
  import type { PeakHours } from "#lib/types.ts";
  import Loaded from "#lib/ui/Loaded.svelte";
  import Segmented from "#lib/ui/Segmented.svelte";
  import Updated from "#lib/ui/Updated.svelte";
  import { updatedAt } from "#lib/updated.ts";
  import HoursView from "./HoursView.svelte";
  import TabHead from "./TabHead.svelte";

  /** When players play: who is online by weekday and hour (the server counts
   * them every minute), in the time zone chosen, with the busiest and the
   * quietest times called out. */
  const { t, tf } = locale;
  const mine = browserZone();
  const zones = [mine, ...ZONES.filter((z) => z !== mine)];
  const zone = $derived(param("tz", mine));
  const weeks = $derived(Number(param("weeks", "4")) || 4);
  const show = $derived(param("show", "avg") === "max" ? "max" : "avg");
  const offset = $derived(zoneOffset(zone));
  const q = apiQuery<PeakHours>(() => "/analytics/hours?" + new URLSearchParams({ weeks: String(weeks), tz: String(offset) }));
  const measure = $derived(show === "avg" ? t("Average online") : t("Most at once"));
</script>

<div class="stack">
  <TabHead title={t("When players play")} sub={t("Players online by weekday and hour, sampled every minute")}>
    {#if q.data}<Updated at={updatedAt(q)} onRefresh={() => void q.refetch()} />{/if}
  </TabHead>
  <div class="toolbar geo-toolbar">
    <select class="select" aria-label={t("Time zone")} value={zone} onchange={(e) => setParams({ tz: e.currentTarget.value === mine ? null : e.currentTarget.value })}>
      {#each zones as z (z)}
        <option value={z}>{z.replace(/_/g, " ") + " (" + offsetLabel(zoneOffset(z)) + ")" + (z === mine ? " · " + t("yours") : "")}</option>
      {/each}
    </select>
    <Segmented name={t("Weeks")} value={String(weeks)} onChange={(v) => setParams({ weeks: v === "4" ? null : v })}
      options={[["1", t("Last week")], ["4", tf("{n} weeks", { n: 4 })], ["12", tf("{n} weeks", { n: 12 })], ["52", t("A year")]]} />
    <Segmented name={t("Show")} value={show} onChange={(v) => setParams({ show: v === "avg" ? null : v })} options={[["avg", t("Average online")], ["max", t("Most at once")]]} />
  </div>
  <Loaded queries={[q]}>
    {#snippet children([d])}<HoursView {d} {show} {measure} />{/snippet}
  </Loaded>
</div>
