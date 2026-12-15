<script lang="ts">
  import MetricsView from "#lib/components/metrics/MetricsView.svelte";
  import { apiQuery } from "#lib/query.svelte.ts";
  import "#lib/styles/business.css";
  import "#lib/styles/analytics.css";
  import type { Metrics } from "#lib/types.ts";
  import Loaded from "#lib/ui/Loaded.svelte";
  import { updatedAt } from "#lib/updated.ts";

  const q = apiQuery<Metrics>(() => "/metrics", () => ({ refetchInterval: 60_000 }));
</script>

<Loaded queries={[q]}>
  {#snippet children([d])}<MetricsView {d} at={updatedAt(q)} onRefresh={() => void q.refetch()} />{/snippet}
</Loaded>
