<script lang="ts">
  import EconomyView from "#lib/components/economy/EconomyView.svelte";
  import { apiQuery } from "#lib/query.svelte.ts";
  import type { Economy, Metrics } from "#lib/types.ts";
  import Loaded from "#lib/ui/Loaded.svelte";
  import { updatedAt } from "#lib/updated.ts";

  /** Coins, VIP, payments and the shop: the economy and the revenue. */
  const economy = apiQuery<Economy>(() => "/economy");
  const metrics = apiQuery<Metrics>(() => "/metrics");

  function refresh() {
    void economy.refetch();
    void metrics.refetch();
  }
</script>

<Loaded queries={[economy, metrics]}>
  {#snippet children([e, m])}<EconomyView {e} {m} at={updatedAt(economy, metrics)} onRefresh={refresh} />{/snippet}
</Loaded>
