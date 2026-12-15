<script lang="ts" module>
  /** The periods the list can cover, in days. */
  const PERIODS = [7, 30, 90];
  /** How many players are asked for (the most the server lists). */
  const ASKED = 200;
</script>

<script lang="ts">
  import { ServerCog } from "@lucide/svelte";
  import { ApiError } from "#lib/api.ts";
  import { locale } from "#lib/locale.svelte.ts";
  import { param, setParams } from "#lib/params.svelte.ts";
  import { apiQuery } from "#lib/query.svelte.ts";
  import "#lib/styles/players.css";
  import type { ActivePlayers } from "#lib/types.ts";
  import Card from "#lib/ui/Card.svelte";
  import Empty from "#lib/ui/Empty.svelte";
  import ErrorPage from "#lib/ui/ErrorPage.svelte";
  import Segmented from "#lib/ui/Segmented.svelte";
  import Updated from "#lib/ui/Updated.svelte";
  import ActiveList from "./ActiveList.svelte";
  import TabHead from "./TabHead.svelte";

  /**
   * The most active players of the last 7, 30 or 90 days: the accounts that
   * finished a game against another player or signed in, the most games
   * first, each with its games, those rated, the share won, the days it
   * signed in, the hours of the clock it was online in (when the period is
   * within what the server keeps of them), its last game and the platforms
   * it signed in with. Any column orders the list; a row opens the player's
   * page. The period and the order are in the address.
   */
  const { t, tf } = locale;
  // Its own name in the address: the Coins tab's `days` is another period.
  const days = $derived(PERIODS.find((n) => n === Number(param("period"))) ?? 7);
  const q = apiQuery<ActivePlayers>(() => `/analytics/active?days=${days}&limit=${ASKED}`, () => ({ placeholderData: (prev) => prev, refetchInterval: 60_000 }));
  // A game server before 0.14.4 has no such list.
  const older = $derived(q.data === undefined && q.error instanceof ApiError && q.error.status === 404);
</script>

<div class="stack">
  <TabHead title={t("The most active players")} sub={t("The accounts that played against another player or signed in during the period, the most games first")}>
    <Segmented name={t("Period")} value={String(days)} onChange={(v) => setParams({ period: v === "7" ? null : v })}
      options={PERIODS.map((n) => [String(n), tf("{n} days", { n })])} />
    {#if q.data}<Updated at={q.dataUpdatedAt} onRefresh={() => void q.refetch()} />{/if}
  </TabHead>
  {#if older}
    <Card>
      <Empty icon={ServerCog} title={t("The game server doesn't list this yet")} text={t("The list of the most active players comes with version 0.14.4 of the server.")} />
    </Card>
  {:else if q.data}
    <ActiveList d={q.data} stale={q.isPlaceholderData} />
  {:else if q.isError}
    <Card><ErrorPage error={q.error} onRetry={() => void q.refetch()} /></Card>
  {:else}
    <div class="skeleton tall" aria-busy="true" aria-label={t("Loading…")}></div>
  {/if}
</div>
