<script lang="ts">
  import { Radio, Trophy, Users } from "@lucide/svelte";
  import { createInfiniteQuery } from "@tanstack/svelte-query";
  import { api } from "#lib/api.ts";
  import DoublesTable from "#lib/components/modes/DoublesTable.svelte";
  import LiveDoublesTable from "#lib/components/modes/LiveDoublesTable.svelte";
  import { locale } from "#lib/locale.svelte.ts";
  import { parseDoublesPage, parseDoublesRatings } from "#lib/modes.ts";
  import { RULES } from "#lib/rules.ts";
  import { toast } from "#lib/toasts.svelte.ts";
  import type { UserDetail } from "#lib/types.ts";
  import Btn from "#lib/ui/Btn.svelte";
  import Card from "#lib/ui/Card.svelte";
  import CardHead from "#lib/ui/CardHead.svelte";
  import DataTable from "#lib/ui/DataTable.svelte";
  import Empty from "#lib/ui/Empty.svelte";
  import ErrorPage from "#lib/ui/ErrorPage.svelte";
  import PageLoading from "#lib/ui/PageLoading.svelte";
  import RulesBadge from "#lib/ui/RulesBadge.svelte";

  /** A player's doubles: their record under each of the rules, the games
   * they play now, and those they finished. */
  let { d }: { d: UserDetail } = $props();

  const { t, tn, fmtNum, fmtPct } = locale;
  const name = $derived(d.user.username);
  const ratings = $derived(parseDoublesRatings(d.doubles_ratings));
  const q = createInfiniteQuery(() => {
    const player = name;
    return {
      queryKey: ["/doubles", player],
      initialPageParam: null as number | null,
      queryFn: async ({ pageParam, signal }) =>
        parseDoublesPage(await api("/doubles?" + new URLSearchParams({ player, limit: "50", ...(pageParam ? { before: String(pageParam) } : {}) }), { signal })),
      getNextPageParam: (last) => last.next ?? undefined,
    };
  });
  const games = $derived(q.data?.pages.flatMap((p) => p.games) ?? []);
  const live = $derived(q.data?.pages[0]?.live ?? []);

  async function loadMore() {
    const r = await q.fetchNextPage();
    if (r.isError) toast(r.error instanceof Error ? r.error.message : String(r.error), "error");
  }
</script>

<div class="stack modes-page">
  <Card>
    <CardHead title={t("Doubles ratings")} sub={t("Their own, apart from the singles ratings")} icon={Users}>
      <a class="btn sm ghost" href={"/doubles?player=" + encodeURIComponent(name)}>{t("In the doubles list")}</a>
    </CardHead>
    <DataTable
      cards={false}
      headers={[
        t("Rules"),
        { label: t("Rating"), cls: "num" },
        { label: t("Peak"), cls: "num" },
        { label: t("Rated games"), cls: "num" },
        { label: t("Wins"), cls: "num" },
        { label: t("Won"), cls: "num" },
      ]}
    >
      {#each RULES as r (r)}
        {@const x = ratings[r]}
        <tr>
          <td><RulesBadge rules={r} long /></td>
          <td class="num"><b>{fmtNum(x.rating)}</b></td>
          <td class="num">{fmtNum(x.peak_rating)}</td>
          <td class="num">{fmtNum(x.games)}</td>
          <td class="num">{fmtNum(x.wins)}</td>
          <td class="num">{x.games ? fmtPct((x.wins * 100) / x.games, 1) : "—"}</td>
        </tr>
      {/each}
    </DataTable>
  </Card>
  {#if live.length}
    <Card>
      <CardHead title={t("Playing now")} icon={Radio} />
      <LiveDoublesTable games={live} />
    </Card>
  {/if}
  {#if q.isError && !q.data}
    <ErrorPage error={q.error} onRetry={() => void q.refetch()} />
  {:else if !q.data}
    <PageLoading />
  {:else}
    <Card>
      <CardHead title={t("Doubles games")} sub={tn(games.length, "{n} game shown", "{n} games shown")} icon={Trophy} />
      {#if games.length}
        <DoublesTable {games} player={name} />
        {#if q.hasNextPage}
          <div class="pager">
            <span></span>
            <Btn label={t("Load more")} kind="sm primary" busy={q.isFetchingNextPage} onclick={() => void loadMore()} />
          </div>
        {/if}
      {:else}
        <Empty icon={Users} title={t("No doubles game yet")} text={t("They haven't finished a doubles game.")} />
      {/if}
    </Card>
  {/if}
</div>
