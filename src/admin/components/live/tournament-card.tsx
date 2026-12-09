"use client";

import { Check, Clock, Crown, Flame, Lock, Search, Table, Target, Trophy, X } from "lucide-react";
import Link from "@/admin/components/link";
import { useRefresh } from "@/admin/components/providers";
import { useDialogs } from "@/admin/components/providers/dialogs";
import { useLocale } from "@/admin/components/providers/locale";
import { useToasts } from "@/admin/components/providers/toasts";
import { Avatar, Badge, Btn, Card, DataTable, Meter, RulesBadge, TimeAgo, playerHref, useBusy } from "@/admin/components/ui/bits";
import { api, seg } from "@/admin/lib/api";
import { useIsAdmin } from "@/admin/lib/hooks";
import { recordOf } from "@/admin/lib/rules";
import type { LivePlayer } from "@/admin/lib/types";
import { standingsOf, type LiveTournament } from "./live-data";

/** The host the server gives the tournaments it runs itself. */
const SERVER_HOST = "Snook Legend";

/** What a player online is doing, as a badge: blue while in a game, amber
 * while waiting for an opponent, quiet otherwise. */
export function Doing({ p }: { p: LivePlayer }) {
  const { t } = useLocale();
  if (p.status === "available" && p.searching) return <Badge kind="warning" icon={Search}>{t("Looking for a game")}</Badge>;
  if (p.status === "available" && p.vs_computer) return <Badge icon={Target}>{t("Against the computer")}</Badge>;
  if (p.status === "available" && p.away) return <Badge icon={Clock}>{t("Away")}</Badge>;
  if (p.status === "playing") return <Badge kind="info dot">{t("Playing")}</Badge>;
  if (p.status === "waiting") return <Badge kind="warning" icon={Table}>{t("At a table")}</Badge>;
  if (p.status === "available") return <Badge>{t("In the lounge")}</Badge>;
  return <Badge>{p.status}</Badge>;
}

/** A tournament on the server now: what it is, its figures, and its
 * bracket (knockout), standings (arena) or players (signing up). */
export function TournamentCard({ tm }: { tm: LiveTournament }) {
  const { t, tf, fmtNum } = useLocale();
  const admin = useIsAdmin();
  const dialogs = useDialogs();
  const { attempt } = useToasts();
  const refresh = useRefresh();
  const [busy, run] = useBusy();
  const state = ({ registering: [t("Signing up"), "warning"], running: [t("Running"), "success dot"], finished: [t("Finished"), ""] } as Record<string, [string, string]>)[tm.state] || [tm.state, ""];

  const cancel = async () => {
    const ok = await dialogs.confirm({
      title: tf("Call off “{name}”?", { name: tm.name }),
      text: t("Every entry fee goes back and the players are told. It can't be undone."),
      confirm: t("Call off"),
    });
    if (ok && (await run(() => attempt(() => api("/tournaments/" + seg(tm.id) + "/cancel", { method: "POST" }), t("Tournament called off."))))) void refresh();
  };

  const ratings = new Map(tm.players.map((p) => [p.username, recordOf(p, tm.rules).rating]));
  // The server names itself (the game's name, which no username can be:
  // they have no spaces) as the host of the tournaments it runs.
  const host = tm.host && tm.host !== SERVER_HOST ? tm.host : null;
  const rounds = tm.rounds || [];
  const standings = standingsOf(tm);
  const prizes = tm.prizes || [0, 0];
  // The runner-up: whoever lost the final.
  const final = rounds.length ? rounds[rounds.length - 1][0] : undefined;
  const runnerUp = tm.champion && final && (final.winner === 0 || final.winner === 1) ? final.players[1 - final.winner] : null;
  const when =
    tm.state === "registering" && tm.starts_at ? { label: t("Starts"), at: tm.starts_at }
      : tm.state === "running" && tm.format === "arena" && tm.ends_at ? { label: t("Ends"), at: tm.ends_at }
        : tm.state === "running" && tm.starts_at ? { label: t("Started"), at: tm.starts_at }
          : null;

  return (
    <Card className={"live-tm " + tm.state}>
      <div className="live-tm-head">
        <span className="live-tm-icon" aria-hidden>
          <Trophy className="icon" />
        </span>
        <div className="live-tm-title">
          <h3>
            <span className="live-tm-name">{tm.name}</span>
            <Badge kind={state[1]}>{state[0]}</Badge>
          </h3>
          <span className="badges">
            <RulesBadge rules={tm.rules} />
            <Badge>{tm.format === "arena" ? t("Arena") : t("Knockout")}</Badge>
            {tm.rated ? <Badge kind="accent">{t("Rated")}</Badge> : <Badge>{t("Casual")}</Badge>}
            {tm.private ? <Badge icon={Lock}>{t("Private")}</Badge> : null}
          </span>
        </div>
        {admin && tm.state === "registering" ? (
          <Btn label={t("Call off")} kind="sm danger-soft" icon={X} busy={busy} onClick={() => void cancel()} className="live-tm-action" />
        ) : null}
      </div>

      <dl className="live-facts">
        <div>
          <dt>{t("Players")}</dt>
          <dd className="num">
            {tf("{n} of {size}", { n: fmtNum(tm.players.length), size: fmtNum(tm.size) })}
            {tm.state === "registering" ? <Meter value={tm.players.length} max={tm.size} label={t("Players")} /> : null}
          </dd>
        </div>
        <div>
          <dt>{t("Entry")}</dt>
          <dd className="num">{tm.entry_fee ? tf("{n} coins", { n: fmtNum(tm.entry_fee) }) : t("Free")}</dd>
        </div>
        {prizes[0] || prizes[1] ? (
          <div>
            <dt>{t("Prizes")}</dt>
            <dd className="num" title={tf("Champion: {first} coins · runner-up: {second} coins", { first: fmtNum(prizes[0]), second: fmtNum(prizes[1]) })}>
              {tf("{first} · {second} coins", { first: fmtNum(prizes[0]), second: fmtNum(prizes[1]) })}
            </dd>
          </div>
        ) : null}
        <div>
          <dt>{t("Organised by")}</dt>
          <dd className="ellipsis">{host ? <Link href={playerHref(host)}>{host}</Link> : t("The server")}</dd>
        </div>
        {when ? (
          <div>
            <dt>{when.label}</dt>
            <dd><TimeAgo at={when.at} /></dd>
          </div>
        ) : null}
      </dl>

      <div className="live-tm-body">
        {tm.champion ? (
          <div className="live-champ">
            <span className="live-champ-icon" aria-hidden>
              <Crown className="icon" />
            </span>
            <div className="live-champ-who">
              <span>{t("Champion")}</span>
              <Link href={playerHref(tm.champion)}>{tm.champion}</Link>
            </div>
            {runnerUp ? (
              <div className="live-champ-who second">
                <span>{t("Runner-up")}</span>
                <Link href={playerHref(runnerUp)}>{runnerUp}</Link>
              </div>
            ) : null}
          </div>
        ) : null}
        {tm.format !== "arena" && rounds.length ? (
          <Bracket rounds={rounds} ratings={ratings} />
        ) : tm.format === "arena" && standings.length ? (
          <ArenaStandings tm={tm} ratings={ratings} />
        ) : tm.players.length ? (
          <div className="live-chips">
            {tm.players.map((p) => (
              <Link key={p.username} className="live-chip" href={playerHref(p.username)}>
                <Avatar name={p.username} size="xs" code={(p as { avatar?: string }).avatar} />
                <span className="ellipsis">{p.username}</span>
                <span className="num faint">{fmtNum(ratings.get(p.username))}</span>
              </Link>
            ))}
          </div>
        ) : (
          <p className="faint">{t("Nobody has signed up yet.")}</p>
        )}
      </div>
    </Card>
  );
}

type Match = NonNullable<LiveTournament["rounds"]>[number][number];

/** A knockout's bracket: a column a round, the lines joining each pair of
 * games to the next (on a phone, the rounds one under another). */
function Bracket({ rounds, ratings }: { rounds: Match[][]; ratings: Map<string, number> }) {
  const { t, tf } = useLocale();
  const n = rounds.length;
  const name = (k: number) =>
    k === n - 1 ? t("Final") : k === n - 2 ? t("Semi-finals") : k === n - 3 ? t("Quarter-finals") : tf("Round {n}", { n: k + 1 });
  return (
    <div className="live-bracket">
      {rounds.map((round, k) => (
        <section key={k} className={"live-round" + (k + 1 < n && rounds[k + 1].length * 2 === round.length ? " feeds" : "") + (k ? " fed" : "")} aria-label={name(k)}>
          <h4 className="live-round-name">{name(k)}</h4>
          <div className="live-round-games">
            {round.map((m, j) => (
              <div key={j} className="live-cell">
                <MatchBox m={m} first={k === 0} ratings={ratings} />
              </div>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

function MatchBox({ m, first, ratings }: { m: Match; first: boolean; ratings: Map<string, number> }) {
  const { t, fmtNum } = useLocale();
  const decided = m.winner === 0 || m.winner === 1;
  return (
    <div className={"live-match" + (m.live ? " on" : "") + (decided ? " done" : "")}>
      {m.live ? <span className="live-match-tag">{t("Live")}</span> : null}
      {[0, 1].map((s) => {
        const who = m.players[s];
        const won = m.winner === s;
        return (
          <div key={s} className={"live-slot" + (won ? " won" : decided ? " lost" : "") + (who ? "" : " empty")}>
            {who ? (
              <>
                <Link className="ellipsis" href={playerHref(who)}>{who}</Link>
                {ratings.has(who) ? <span className="num live-slot-rating">{fmtNum(ratings.get(who))}</span> : null}
              </>
            ) : (
              <span className="ellipsis">{first ? t("Bye") : t("To be decided")}</span>
            )}
            {won ? (
              <>
                <Check className="icon" aria-hidden />
                <span className="sr-only">{t("Winner")}</span>
              </>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}

/** An arena's table: points so far (a win is 2, 4 on a streak from the
 * third win in a row), best first. */
function ArenaStandings({ tm, ratings }: { tm: LiveTournament; ratings: Map<string, number> }) {
  const { t, tf, tn, fmtNum } = useLocale();
  const rows = standingsOf(tm);
  const top = Math.max(1, ...rows.map((s) => s.points));
  const pictures = new Map(tm.players.map((p) => [p.username, (p as { avatar?: string }).avatar]));
  const games = rows.some((s) => s.games !== null);
  return (
    <div className="live-standings">
      <DataTable cards={false} headers={["#", t("Player"), ...(games ? [{ label: t("Games"), cls: "num" }] : []), { label: t("Points"), cls: "num" }]}>
        {rows.map((s, k) => (
          <tr key={s.username} className={k === 0 && s.points > 0 ? "live-lead" : ""}>
            <td className="num live-rank">{fmtNum(k + 1)}</td>
            <td>
              <span className="live-standing-name">
                <Avatar name={s.username} size="xs" code={pictures.get(s.username)} />
                <Link className="ellipsis" href={playerHref(s.username)}>{s.username}</Link>
                {ratings.has(s.username) ? <span className="num faint live-hide-xs">{fmtNum(ratings.get(s.username))}</span> : null}
                {s.streak >= 3 ? (
                  <Badge kind="warning" icon={Flame} title={tf("{n} wins in a row: a win is worth 4 points", { n: s.streak })}>
                    {fmtNum(s.streak)}
                  </Badge>
                ) : null}
              </span>
            </td>
            {games ? <td className="num muted">{s.games === null ? "—" : fmtNum(s.games)}</td> : null}
            <td className="num">
              <span className="live-points" title={tn(s.points, "{n} point", "{n} points")}>
                <Meter value={s.points} max={top} tone="success" label={t("Points")} />
                <b>{fmtNum(s.points)}</b>
              </span>
            </td>
          </tr>
        ))}
      </DataTable>
    </div>
  );
}
