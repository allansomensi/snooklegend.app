<script lang="ts">
  import SystemView from "#lib/components/system/SystemView.svelte";
  import { apiQuery } from "#lib/query.svelte.ts";
  import "#lib/styles/modes.css";
  import type { System, UsersPage } from "#lib/types.ts";
  import Loaded from "#lib/ui/Loaded.svelte";
  import { updatedAt } from "#lib/updated.ts";

  /** The server: its health, its configuration, how busy it is and the
   * staff, refreshed every 30 seconds. */
  const system = apiQuery<System>(() => "/system", () => ({ refetchInterval: 30_000 }));
  const staff = apiQuery<UsersPage>(() => "/users?filter=staff&sort=name", () => ({ refetchInterval: 30_000 }));
</script>

<Loaded queries={[system, staff]}>
  {#snippet children([s, st])}
    <SystemView {s} staff={st} at={updatedAt(system, staff)} onRefresh={() => [system, staff].forEach((q) => void q.refetch())} />
  {/snippet}
</Loaded>
