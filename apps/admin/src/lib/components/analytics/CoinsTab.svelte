<script lang="ts">
  import { locale } from "#lib/locale.svelte.ts";
  import { param, setParams } from "#lib/params.svelte.ts";
  import { apiQuery } from "#lib/query.svelte.ts";
  import type { CoinAnalytics } from "#lib/types.ts";
  import Loaded from "#lib/ui/Loaded.svelte";
  import Segmented from "#lib/ui/Segmented.svelte";
  import Updated from "#lib/ui/Updated.svelte";
  import { updatedAt } from "#lib/updated.ts";
  import CoinsView from "./CoinsView.svelte";
  import TabHead from "./TabHead.svelte";

  /** The coin economy: coins made and spent each day, and the coins in
   * wallets, over the days chosen (?days=). */
  const { t, tf } = locale;
  const days = $derived(Number(param("days", "30")) || 30);
  const q = apiQuery<CoinAnalytics>(() => "/analytics/coins?days=" + days);
</script>

<div class="stack">
  <TabHead title={t("The coin economy")} sub={t("Coins made and spent each day, and the coins in wallets")}>
    <Segmented name={t("Days")} value={String(days)} onChange={(v) => setParams({ days: v === "30" ? null : v })}
      options={[["7", tf("{n} days", { n: 7 })], ["30", tf("{n} days", { n: 30 })], ["90", tf("{n} days", { n: 90 })], ["365", t("A year")]]} />
    {#if q.data}<Updated at={updatedAt(q)} onRefresh={() => void q.refetch()} />{/if}
  </TabHead>
  <Loaded queries={[q]}>
    {#snippet children([d])}<CoinsView {d} {days} />{/snippet}
  </Loaded>
</div>
