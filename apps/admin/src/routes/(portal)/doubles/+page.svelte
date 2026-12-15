<script lang="ts">
  import { Activity, Search, Swords, Trophy, Undo2, UserRound, UsersRound, X } from "@lucide/svelte";
  import { createInfiniteQuery } from "@tanstack/svelte-query";
  import { api, ApiError } from "#lib/api.ts";
  import DoublesTable from "#lib/components/modes/DoublesTable.svelte";
  import LiveDoublesTable from "#lib/components/modes/LiveDoublesTable.svelte";
  import { locale } from "#lib/locale.svelte.ts";
  import { parseDoublesPage } from "#lib/modes.ts";
  import { DebouncedParam, param, setParams } from "#lib/params.svelte.ts";
  import "#lib/styles/business.css";
  import "#lib/styles/modes.css";
  import { toast } from "#lib/toasts.svelte.ts";
  import AlertBox from "#lib/ui/AlertBox.svelte";
  import Badge from "#lib/ui/Badge.svelte";
  import Btn from "#lib/ui/Btn.svelte";
  import Card from "#lib/ui/Card.svelte";
  import CardHead from "#lib/ui/CardHead.svelte";
  import Empty from "#lib/ui/Empty.svelte";
  import ErrorPage from "#lib/ui/ErrorPage.svelte";
  import Kpi from "#lib/ui/Kpi.svelte";
  import PageHead from "#lib/ui/PageHead.svelte";
  import PageLoading from "#lib/ui/PageLoading.svelte";
  import Updated from "#lib/ui/Updated.svelte";
  import { playerHref } from "#lib/words.ts";

  const PAGE = 50;

  /** The doubles games: those being played on this server (or just over),
   * then the stored ones, newest first, a player's only if asked. */
  const { t, tf, tn, fmtNum } = locale;
  const search = new DebouncedParam("player", 400);
  const player = $derived(param("player"));

  const q = createInfiniteQuery(() => {
    const name = player;
    return {
      queryKey: ["/doubles", name],
      initialPageParam: null as number | null,
      queryFn: async ({ pageParam, signal }) => {
        const query = new URLSearchParams({ limit: String(PAGE), ...(name ? { player: name } : {}), ...(pageParam ? { before: String(pageParam) } : {}) });
        return parseDoublesPage(await api("/doubles?" + query, { signal }));
      },
      getNextPageParam: (last) => last.next ?? undefined,
      placeholderData: (prev) => prev,
      refetchInterval: 20_000,
    };
  });

  const live = $derived(q.data?.pages[0]?.live ?? []);
  const games = $derived(q.data?.pages.flatMap((p) => p.games) ?? []);
  const playing = $derived(live.filter((g) => !g.finished));
  const annulled = $derived(games.filter((g) => g.voided_at).length);

  async function loadMore() {
    const r = await q.fetchNextPage();
    if (r.isError) toast(r.error instanceof Error ? r.error.message : String(r.error), "error");
  }

  function clear() {
    search.set("");
    void setParams({ player: null });
  }
</script>

<div class="modes-page">
  <PageHead title={t("Doubles")} sub={t("Two against two: the games being played and those finished")}>
    {#if q.data}<Updated at={q.dataUpdatedAt} live onRefresh={() => void q.refetch()} />{/if}
  </PageHead>

  <div class="toolbar adm-toolbar">
    <span class="adm-search">
      <Search class="icon" aria-hidden="true" />
      <input class="input" type="search" placeholder={t("A player's games: their username")} aria-label={t("Player")} value={search.value}
        oninput={(e) => search.set(e.currentTarget.value)} />
    </span>
    {#if player}
      <span class="badge accent">
        {tf("Player: {name}", { name: player })}
        <Btn label={t("Clear")} kind="sm ghost" icon={X} iconOnly onclick={clear} />
      </span>
      <a class="btn sm" href={playerHref(player, "doubles")}>
        <UserRound class="icon" aria-hidden="true" />
        {t("Their page")}
      </a>
    {/if}
  </div>

  {#if q.isError && !q.data}
    {#if q.error instanceof ApiError && q.error.status === 404 && player}
      <AlertBox tone="warning" title={tf("No player is called “{name}”", { name: player })} text={t("Check the name, or clear the filter.")}>
        {#snippet action()}<Btn label={t("Clear")} kind="sm" icon={X} onclick={clear} />{/snippet}
      </AlertBox>
    {:else}
      <ErrorPage error={q.error} onRetry={() => void q.refetch()} />
    {/if}
  {:else if !q.data}
    <PageLoading />
  {:else}
    <div class="stack">
      <div class="kpis cols-4">
        <Kpi label={t("Being played")} value={fmtNum(playing.length)} sub={tn(live.length - playing.length, "{n} just over", "{n} just over")} icon={Activity} tone="success" />
        <Kpi label={t("Rated now")} value={fmtNum(playing.filter((g) => g.rated).length)} sub={t("of the games being played")} icon={Swords} tone="info" />
        <Kpi label={t("Finished, shown")} value={fmtNum(games.length)} sub={q.hasNextPage ? t("more to load") : t("all of them")} icon={Trophy} />
        <Kpi label={t("Annulled, shown")} value={fmtNum(annulled)} sub={t("rating changes given back")} icon={Undo2} tone={annulled ? "danger" : ""} />
      </div>

      <Card>
        <CardHead title={t("Being played")} icon={Activity} sub={t("On this server · refreshes every 20 seconds")}>
          {#if playing.length}<Badge kind="success dot">{tn(playing.length, "{n} playing", "{n} playing")}</Badge>{/if}
        </CardHead>
        {#if live.length}
          <LiveDoublesTable games={live} />
        {:else}
          <Empty compact icon={UsersRound} title={player ? tf("{name} isn't playing doubles now", { name: player }) : t("No doubles game now")}
            text={t("Games of two against two show up here while they are played.")} />
        {/if}
      </Card>

      <Card class={{ "loading-soft": q.isFetching && !q.isFetchingNextPage }}>
        <CardHead title={player ? tf("{name}'s doubles games", { name: player }) : t("Finished games")} icon={Trophy} sub={t("Newest first")} />
        {#if games.length}
          <DoublesTable {games} player={player || undefined} />
          <div class="pager">
            <span>{tn(games.length, "{n} game shown", "{n} games shown")}</span>
            {#if q.hasNextPage}<Btn label={t("Load more")} kind="sm primary" busy={q.isFetchingNextPage} onclick={() => void loadMore()} />{/if}
          </div>
        {:else}
          <Empty icon={Trophy} title={t("No doubles game yet")} text={player ? t("They haven't finished a doubles game.") : t("Finished doubles games show up here.")} />
        {/if}
      </Card>
    </div>
  {/if}
</div>
