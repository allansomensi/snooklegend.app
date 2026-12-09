"use client";

import { ArrowDown, ArrowUp, ChevronDown, ChevronUp, ChevronsUpDown, CircleHelp, Flame, ServerCog } from "lucide-react";
import Link from "@/admin/components/link";
import { useRouter } from "@/admin/lib/navigation";
import { useState } from "react";
import { PlatformBadges } from "@/admin/components/platform";
import { useLocale } from "@/admin/components/providers/locale";
import {
  Badge, Btn, Card, DataTable, Empty, ErrorPage, Flag, RoleBadge, Segmented, TimeAgo, Updated, clickable, playerHref, type Header,
} from "@/admin/components/ui/bits";
import { msg } from "@/admin/i18n";
import { ApiError } from "@/admin/lib/api";
import { useApi, useQueryParams } from "@/admin/lib/hooks";
import { ACTIVE_SORTS, sortActive, winShare, type ActiveSort } from "@/admin/lib/ops";
import type { ActivePlayer, ActivePlayers } from "@/admin/lib/types";
import { TabHead } from "./parts";
import "@/admin/styles/players.css";

/** The periods the list can cover, in days. */
const PERIODS = [7, 30, 90];
/** How many players are asked for (the most the server lists), and how
 * many are shown before "Show all". */
const ASKED = 200;
const FIRST = 50;
/** The orders, as a phone names them (a table's headings are hidden there). */
const ORDERS: Record<ActiveSort, string> = {
  games: msg("Most games"), rated: msg("Most rated games"), win: msg("Best win rate"), days: msg("Most days active"),
  hours: msg("Most hours online"), last_game: msg("Played most recently"), name: msg("Name"),
};

/**
 * The most active players of the last 7, 30 or 90 days: the accounts that
 * finished a game against another player or signed in, the most games
 * first, each with its games, those rated, the share won, the days it
 * signed in, the hours of the clock it was online in (when the period is
 * within what the server keeps of them), its last game and the platforms
 * it signed in with. Any column orders the list; a row opens the player's
 * page. The period and the order are in the address.
 */
export function ActiveTab() {
  const { t, tf } = useLocale();
  const { get, set } = useQueryParams();
  // Its own name in the address: the Coins tab's `days` is another period.
  const days = PERIODS.includes(Number(get("period"))) ? Number(get("period")) : 7;
  const q = useApi<ActivePlayers>(`/analytics/active?days=${days}&limit=${ASKED}`, { placeholderData: (prev) => prev, refetchInterval: 60000 });
  // A game server before 0.14.4 has no such list.
  const older = q.data === undefined && q.error instanceof ApiError && q.error.status === 404;
  return (
    <div className="stack">
      <TabHead title={t("The most active players")} sub={t("The accounts that played against another player or signed in during the period, the most games first")}>
        <Segmented<string> name={t("Period")} value={String(days)} onChange={(v) => set({ period: v === "7" ? null : v })}
          options={PERIODS.map((n) => [String(n), tf("{n} days", { n })])} />
        {q.data ? <Updated at={q.dataUpdatedAt} onRefresh={() => void q.refetch()} /> : null}
      </TabHead>
      {older ? (
        <Card>
          <Empty icon={ServerCog} title={t("The game server doesn't list this yet")} text={t("The list of the most active players comes with version 0.14.4 of the server.")} />
        </Card>
      ) : q.data ? (
        <ActiveList d={q.data} stale={q.isPlaceholderData} />
      ) : q.isError ? (
        <Card><ErrorPage error={q.error} onRetry={() => void q.refetch()} /></Card>
      ) : (
        <div className="skeleton tall" aria-busy="true" aria-label={t("Loading…")} />
      )}
    </div>
  );
}

function ActiveList({ d, stale }: { d: ActivePlayers; stale: boolean }) {
  const { t, tf, tn, fmtNum } = useLocale();
  const { get, set } = useQueryParams();
  const [all, setAll] = useState(false);
  // The hours are there only over a period the server keeps them for.
  const hours = d.players.some((p) => p.hours_online !== undefined);
  const asked = get("by") as ActiveSort;
  const by: ActiveSort = ACTIVE_SORTS.includes(asked) && (asked !== "hours" || hours) ? asked : "games";
  const reversed = get("rev") === "1";
  const order = (key: ActiveSort, rev: boolean) => set({ by: key === "games" ? null : key, rev: rev ? 1 : null });
  const sorted = sortActive(d.players, by, reversed);
  const shown = all ? sorted : sorted.slice(0, FIRST);
  // A heading that orders the list: once for its own order (the most
  // first, names from A), again for the other way round.
  const head = (key: ActiveSort, label: string, num = true): Header => {
    const on = by === key;
    // The arrow shows which way the values run down the column.
    const down = (key === "name") === reversed;
    const Icon = !on ? ChevronsUpDown : down ? ArrowDown : ArrowUp;
    return {
      text: label,
      cls: (num ? "num " : "") + "geo-act-th" + (on ? " geo-on" : ""),
      sort: !on ? "none" : down ? "descending" : "ascending",
      label: (
        <button type="button" className="geo-act-sort" title={tf("Order by: {what}", { what: t(ORDERS[key]) })} onClick={() => order(key, on ? !reversed : false)}>
          {label}
          <Icon className="icon" aria-hidden />
        </button>
      ),
    };
  };
  const headers: Header[] = [
    { label: "#", cls: "geo-act-rank" },
    head("name", t("Player"), false),
    head("games", t("Games")),
    head("rated", t("Rated")),
    head("win", t("Win rate")),
    head("days", t("Days active")),
    ...(hours ? [head("hours", t("Hours online"))] : []),
    head("last_game", t("Last game"), false),
    t("Plays on"),
  ];
  return (
    <Card className={"pl-list geo-act" + (stale ? " is-stale" : "")}>
      <div className="pl-results" aria-live="polite">
        <span className="geo-act-count">
          <b className="pl-count">{tn(d.total, "{n} active account", "{n} active accounts")}</b>
          {d.total > d.players.length ? (
            <span className="faint">{tf("the {n} with the most games are listed", { n: fmtNum(d.players.length) })}</span>
          ) : null}
        </span>
        {d.players.length ? (
          <select className="select geo-act-order" aria-label={t("Order")} value={by} onChange={(e) => order(e.target.value as ActiveSort, false)}>
            {ACTIVE_SORTS.filter((k) => k !== "hours" || hours).map((k) => <option key={k} value={k}>{t(ORDERS[k])}</option>)}
          </select>
        ) : null}
      </div>
      {d.players.length ? (
        <DataTable className="geo-act-table" lead={2} headers={headers}>
          {shown.map((p, k) => <ActiveRow key={p.username} p={p} rank={k + 1} days={d.days} hours={hours} by={by} />)}
        </DataTable>
      ) : (
        <Empty icon={Flame} title={t("Nobody was active in these days")}
          text={t("An account shows up here once it finishes a game against another player or signs in to the game.")} />
      )}
      {sorted.length > FIRST ? (
        <div className="card-foot geo-foot">
          <Btn kind="sm ghost" icon={all ? ChevronUp : ChevronDown} onClick={() => setAll(!all)}
            label={all ? t("Show fewer") : tf("Show all {n}", { n: fmtNum(sorted.length) })} />
        </div>
      ) : null}
      <div className="card-foot geo-note">
        <CircleHelp className="icon" aria-hidden />
        <span>
          {t("Games are those of one player against another that ended in the period: casual, rated, in tournaments and by correspondence. Doubles and games against the computer or the clock are not counted. Days active are the days the account signed in to the game; the period is whole days in UTC, today included.")}
          {" "}
          {hours || d.days <= d.hours_days
            ? t("Hours online are the hours of the clock in which the account was online, not the time played: five minutes in an hour count as that hour.")
            : tf("Hours online are kept for {n} days: they show over a period no longer than that.", { n: fmtNum(d.hours_days) })}
        </span>
      </div>
    </Card>
  );
}

/** An account: its place in the order, its flag and name (to its page),
 * what it did in the period and what it plays on. */
function ActiveRow({ p, rank, days, hours, by }: { p: ActivePlayer; rank: number; days: number; hours: boolean; by: ActiveSort }) {
  const { t, tf, fmtNum, fmtPct, countryName } = useLocale();
  const router = useRouter();
  const href = playerHref(p.username);
  const share = winShare(p);
  const on = (key: ActiveSort) => (by === key ? " geo-on" : "");
  const none = <span className="faint">—</span>;
  return (
    <tr className="click" {...clickable(() => router.push(href))}>
      <td className="faint num geo-act-rank hide-xs">{fmtNum(rank)}</td>
      <td>
        <span className="person geo-who-name">
          {p.country ? <span className="geo-who-flag" title={countryName(p.country)}><Flag code={p.country} /></span> : <span className="geo-who-flag" aria-hidden />}
          <span className="person-name">
            <Link className="name" href={href} onClick={(e) => e.stopPropagation()}>{p.username}</Link>
            {p.online ? <Badge kind="success dot">{t("Online")}</Badge> : null}
            {p.role !== "player" ? <RoleBadge role={p.role} /> : null}
          </span>
        </span>
      </td>
      <td className={"num" + on("games")}>{p.games ? fmtNum(p.games) : <span className="faint">0</span>}</td>
      <td className={"num" + on("rated")}>{p.rated_games ? fmtNum(p.rated_games) : <span className="faint">0</span>}</td>
      <td className={"num" + on("win")} title={share === null ? undefined : tf("{wins} of {games} games won", { wins: fmtNum(p.wins), games: fmtNum(p.games) })}>
        {share === null ? none : fmtPct(share, 0)}
      </td>
      <td className={"num" + on("days")}>
        <span className="geo-act-days">{fmtNum(p.days_active)}<span className="faint"> / {fmtNum(days)}</span></span>
      </td>
      {hours ? <td className={"num" + on("hours")}>{p.hours_online ? fmtNum(p.hours_online) : <span className="faint">0</span>}</td> : null}
      <td className={"nowrap" + on("last_game")}>{p.last_game_at ? <TimeAgo at={p.last_game_at} /> : none}</td>
      <td className="full">{p.platforms.length ? <PlatformBadges platforms={p.platforms} /> : none}</td>
    </tr>
  );
}
