<script lang="ts">
  import { locale } from "#lib/locale.svelte.ts";
  import { param, setParams } from "#lib/params.svelte.ts";
  import { apiQuery } from "#lib/query.svelte.ts";
  import type { Sellers } from "#lib/types.ts";
  import Loaded from "#lib/ui/Loaded.svelte";
  import Segmented from "#lib/ui/Segmented.svelte";
  import Updated from "#lib/ui/Updated.svelte";
  import { updatedAt } from "#lib/updated.ts";
  import SellersView, { type Period } from "./SellersView.svelte";
  import TabHead from "./TabHead.svelte";

  /** What sells: the shop's items by the coins spent on them over the
   * period chosen (?period=). */
  const { t, tf } = locale;
  const period = $derived.by((): Period => {
    const asked = param("period", "days_30");
    return asked === "days_7" || asked === "all_time" ? asked : "days_30";
  });
  const q = apiQuery<Sellers>(() => "/analytics/sellers");
</script>

<div class="stack">
  <TabHead title={t("What sells")} sub={t("The shop's items by the coins spent on them: the best, the worst and those never sold")}>
    <Segmented name={t("Period")} value={period} onChange={(v) => setParams({ period: v === "days_30" ? null : v })}
      options={[["days_7", tf("{n} days", { n: 7 })], ["days_30", tf("{n} days", { n: 30 })], ["all_time", t("All time")]]} />
    {#if q.data}<Updated at={updatedAt(q)} onRefresh={() => void q.refetch()} />{/if}
  </TabHead>
  <Loaded queries={[q]}>
    {#snippet children([d])}<SellersView {d} {period} />{/snippet}
  </Loaded>
</div>
