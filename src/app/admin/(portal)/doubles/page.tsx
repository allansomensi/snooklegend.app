"use client";

import { useInfiniteQuery } from "@tanstack/react-query";
import { Activity, Search, Swords, Trophy, Undo2, UserRound, UsersRound, X } from "lucide-react";
import Link from "@/admin/components/link";
import { DoublesTable, LiveDoublesTable } from "@/admin/components/modes/doubles";
import { useLocale } from "@/admin/components/providers/locale";
import { useToasts } from "@/admin/components/providers/toasts";
import { AlertBox, Badge, Btn, Card, CardHead, Empty, ErrorPage, Kpi, PageHead, PageLoading, Updated, playerHref } from "@/admin/components/ui/bits";
import { ApiError, api } from "@/admin/lib/api";
import { useDebouncedParam, useQueryParams } from "@/admin/lib/hooks";
import { parseDoublesPage } from "@/admin/lib/modes";
import "@/admin/styles/business.css";
import "@/admin/styles/modes.css";

const PAGE = 50;

/** The doubles games: those being played on this server (or just over),
 * then the stored ones, newest first, a player's only if asked. */
export default function DoublesPage() {
  const { t, tf, tn, fmtNum } = useLocale();
  const { toast } = useToasts();
  const { get, set } = useQueryParams();
  const [search, setSearch] = useDebouncedParam("player", 400);
  const player = get("player");

  const q = useInfiniteQuery({
    queryKey: ["/doubles", player],
    initialPageParam: null as number | null,
    queryFn: async ({ pageParam, signal }) =>
      parseDoublesPage(await api("/doubles?" + new URLSearchParams({ limit: String(PAGE), ...(player ? { player } : {}), ...(pageParam ? { before: String(pageParam) } : {}) }), { signal })),
    getNextPageParam: (last) => last.next ?? undefined,
    placeholderData: (prev) => prev,
    refetchInterval: 20000,
  });
  const loadMore = async () => {
    const r = await q.fetchNextPage();
    if (r.isError) toast(r.error instanceof Error ? r.error.message : String(r.error), "error");
  };
  const clear = () => {
    setSearch("");
    set({ player: null });
  };

  const toolbar = (
    <div className="toolbar adm-toolbar">
      <span className="adm-search">
        <Search className="icon" aria-hidden />
        <input className="input" type="search" placeholder={t("A player's games: their username")} aria-label={t("Player")} value={search}
          onChange={(e) => setSearch(e.target.value)} />
      </span>
      {player ? (
        <span className="badge accent">
          {tf("Player: {name}", { name: player })}
          <Btn label={t("Clear")} kind="sm ghost" icon={X} iconOnly onClick={clear} />
        </span>
      ) : null}
      {player ? (
        <Link className="btn sm" href={playerHref(player, "doubles")}>
          <UserRound className="icon" aria-hidden />
          {t("Their page")}
        </Link>
      ) : null}
    </div>
  );

  let body;
  if (q.isError && !q.data) {
    body = q.error instanceof ApiError && q.error.status === 404 && player ? (
      <AlertBox tone="warning" title={tf("No player is called “{name}”", { name: player })} text={t("Check the name, or clear the filter.")}
        action={<Btn label={t("Clear")} kind="sm" icon={X} onClick={clear} />} />
    ) : (
      <ErrorPage error={q.error} onRetry={() => void q.refetch()} />
    );
  } else if (!q.data) {
    body = <PageLoading />;
  } else {
    const first = q.data.pages[0];
    const games = q.data.pages.flatMap((p) => p.games);
    const playing = first.live.filter((g) => !g.finished);
    const annulled = games.filter((g) => g.voided_at).length;
    body = (
      <div className="stack">
        <div className="kpis cols-4">
          <Kpi label={t("Being played")} value={fmtNum(playing.length)} sub={tn(first.live.length - playing.length, "{n} just over", "{n} just over")} icon={Activity} tone="success" />
          <Kpi label={t("Rated now")} value={fmtNum(playing.filter((g) => g.rated).length)} sub={t("of the games being played")} icon={Swords} tone="info" />
          <Kpi label={t("Finished, shown")} value={fmtNum(games.length)} sub={q.hasNextPage ? t("more to load") : t("all of them")} icon={Trophy} />
          <Kpi label={t("Annulled, shown")} value={fmtNum(annulled)} sub={t("rating changes given back")} icon={Undo2} tone={annulled ? "danger" : ""} />
        </div>

        <Card>
          <CardHead title={t("Being played")} icon={Activity} sub={t("On this server · refreshes every 20 seconds")}>
            {playing.length ? <Badge kind="success dot">{tn(playing.length, "{n} playing", "{n} playing")}</Badge> : null}
          </CardHead>
          {first.live.length ? (
            <LiveDoublesTable games={first.live} />
          ) : (
            <Empty compact icon={UsersRound} title={player ? tf("{name} isn't playing doubles now", { name: player }) : t("No doubles game now")}
              text={t("Games of two against two show up here while they are played.")} />
          )}
        </Card>

        <Card className={q.isFetching && !q.isFetchingNextPage ? "loading-soft" : ""}>
          <CardHead title={player ? tf("{name}'s doubles games", { name: player }) : t("Finished games")} icon={Trophy} sub={t("Newest first")} />
          {games.length ? (
            <>
              <DoublesTable games={games} player={player || undefined} />
              <div className="pager">
                <span>{tn(games.length, "{n} game shown", "{n} games shown")}</span>
                {q.hasNextPage ? <Btn label={t("Load more")} kind="sm primary" busy={q.isFetchingNextPage} onClick={() => void loadMore()} /> : null}
              </div>
            </>
          ) : (
            <Empty icon={Trophy} title={t("No doubles game yet")} text={player ? t("They haven't finished a doubles game.") : t("Finished doubles games show up here.")} />
          )}
        </Card>
      </div>
    );
  }

  return (
    <div className="modes-page">
      <PageHead title={t("Doubles")} sub={t("Two against two: the games being played and those finished")}>
        {q.data ? <Updated at={q.dataUpdatedAt} live onRefresh={() => void q.refetch()} /> : null}
      </PageHead>
      {toolbar}
      {body}
    </div>
  );
}
