"use client";

import { Activity, ListOrdered, Table, Trophy, Users, UsersRound, type LucideIcon } from "lucide-react";
import Link from "@/admin/components/link";
import type { ReactNode } from "react";
import { GamesPanel } from "@/admin/components/live/games";
import { sortedTournaments } from "@/admin/components/live/live-data";
import { PlayersPanel } from "@/admin/components/live/players";
import { TournamentCard } from "@/admin/components/live/tournament-card";
import { useLocale } from "@/admin/components/providers/locale";
import { Card, Empty, PageHead, Tabs, Updated, usePerRules } from "@/admin/components/ui/bits";
import { Loaded, updatedAt } from "@/admin/components/ui/loaded";
import { useApi, useQueryParams } from "@/admin/lib/hooks";
import { gamesByRules } from "@/admin/lib/rules";
import type { Live, PerRules, System } from "@/admin/lib/types";
import "@/admin/styles/live.css";

/**
 * What happens on the server right now, refreshed every 10 seconds: the
 * figures at the top (each one opens its list), then the games being
 * played, the players online or the tournaments (?tab=).
 */
export default function LivePage() {
  const { t } = useLocale();
  const { get, set } = useQueryParams();
  const tab = get("tab", "games");
  const live = useApi<Live>("/live", { refetchInterval: 10000 });
  const system = useApi<System>("/system", { refetchInterval: 10000 });
  return (
    <Loaded queries={[live, system]}>
      {(d, s) => {
        const playing = d.rooms.filter((r) => !r.finished);
        return (
          <div className="live-page">
            <PageHead title={t("Live")} sub={t("What happens on the server right now · refreshes every 10 seconds")}>
              <Updated at={updatedAt(live, system)} live onRefresh={() => { void live.refetch(); void system.refetch(); }} />
              <Link className="btn" href="/admin/doubles"><UsersRound className="icon" aria-hidden />{t("Doubles")}</Link>
            </PageHead>

            <Summary d={d} s={s} />

            <div className="section">
              <Tabs
                current={tab}
                onChange={(id) => set({ tab: id === "games" ? null : id, status: null, shared: null, who: null, page: null })}
                items={[
                  { id: "games", label: t("Games"), icon: Activity, count: playing.length },
                  { id: "players", label: t("Players online"), icon: Users, count: d.players.length },
                  { id: "tournaments", label: t("Tournaments"), icon: Trophy, count: d.tournaments.length },
                ]}
              />
              {tab === "players" ? (
                <PlayersPanel key="players" d={d} />
              ) : tab === "tournaments" ? (
                d.tournaments.length ? (
                  <div className="stack">{sortedTournaments(d.tournaments).map((tm) => <TournamentCard key={tm.id} tm={tm} />)}</div>
                ) : (
                  <Card><Empty icon={Trophy} title={t("No tournaments now")} text={t("Tournaments being played or signing up show up here, with their brackets.")} /></Card>
                )
              ) : (
                <GamesPanel d={d} onPlayers={() => set({ tab: "players" })} />
              )}
            </div>
          </div>
        );
      }}
    </Loaded>
  );
}

/** The figures of the moment, side by side; each one opens what it counts.
 * What the tabs below count comes from the same answer (/live), so a figure
 * and its tab never differ; the tables and the queue from /system. */
function Summary({ d, s }: { d: Live; s: System }) {
  const { t, tf, tn, fmtNum } = useLocale();
  const perRules = usePerRules();
  const playing = d.rooms.filter((r) => !r.finished);
  const online = gamesByRules(d.players);
  const running = d.tournaments.filter((tm) => tm.state === "running").length;
  const signing = d.tournaments.filter((tm) => tm.state === "registering").length;
  const atTables = d.players.filter((p) => p.status === "waiting").length;
  return (
    <Card className="live-strip">
      <Stat href="/admin/live?tab=players" icon={Users} tone="success" label={t("Online now")} value={d.players.length}
        sub={<RulesSplit n={online} label={perRules(online)} />} />
      <Stat href="/admin/live" icon={Activity} tone="info" label={t("Games in progress")} value={playing.length}
        sub={<RulesSplit n={gamesByRules(playing)} label={perRules(gamesByRules(playing))} />} />
      <Stat href="/admin/live?tab=players&status=looking" icon={Table} label={t("Open tables")} value={s.tables}
        sub={atTables ? tn(atTables, "{n} player waiting", "{n} players waiting") : t("nobody waiting")} />
      <Stat href="/admin/live?tab=players&status=looking" icon={ListOrdered} tone={s.queue ? "warning" : ""} label={t("In the queue")} value={s.queue}
        sub={t("waiting in “Play now”")} />
      <Stat href="/admin/live?tab=tournaments" icon={Trophy} tone={running ? "accent" : ""} label={t("Tournaments")} value={d.tournaments.length}
        sub={d.tournaments.length ? tf("{running} running · {signing} signing up", { running: fmtNum(running), signing: fmtNum(signing) }) : t("none now")} />
    </Card>
  );
}

function Stat({ href, icon: Icon, label, value, sub, tone = "" }: { href: string; icon: LucideIcon; label: string; value: number; sub: ReactNode; tone?: string }) {
  const { fmtNum } = useLocale();
  return (
    <Link href={href} className={("live-stat " + tone).trim()} scroll={false} replace>
      <span className="live-stat-label">
        <Icon className="icon" aria-hidden />
        {label}
      </span>
      <span className="live-stat-value num">{fmtNum(value)}</span>
      <span className="live-stat-sub">{sub}</span>
    </Link>
  );
}

/** How many under each of the rules: a thin bar (green Brazilian, blue
 * official, as their badges) and the words. */
function RulesSplit({ n, label }: { n: PerRules; label: string }) {
  const b = n.brazilian || 0;
  const o = n.official || 0;
  const all = b + o;
  return (
    <>
      <span className="live-split" aria-hidden>
        {all ? (
          <>
            <i className="br" style={{ flexGrow: b }} />
            <i className="of" style={{ flexGrow: o }} />
          </>
        ) : null}
      </span>
      <span className="ellipsis">{label}</span>
    </>
  );
}
