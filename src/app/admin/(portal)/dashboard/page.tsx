"use client";

import { useQueryClient } from "@tanstack/react-query";
import { Activity, ChartColumn, Flag, Trophy, Users } from "lucide-react";
import { NeedsAttention } from "@/admin/components/dashboard/attention";
import { FigureStrip } from "@/admin/components/dashboard/figures";
import { OpenReports, ServerHealth, StaffActivity, ThisWeek } from "@/admin/components/dashboard/side";
import { WherePlayers } from "@/admin/components/dashboard/where";
import { useLocale } from "@/admin/components/providers/locale";
import { Card, CardHead, Delta, Empty, Kpi, Meter, PageHead, Updated, usePerRules } from "@/admin/components/ui/bits";
import { Chart } from "@/admin/components/ui/charts";
import { Loaded, updatedAt } from "@/admin/components/ui/loaded";
import { useApi, useMe } from "@/admin/lib/hooks";
import type { AuditEntry, HourSample, Metrics, Overview, Report } from "@/admin/lib/types";
import "@/admin/styles/dashboard.css";

/**
 * The first page a staff member sees. It answers, top to bottom: is
 * everything fine and what needs me now (one list, the most serious first),
 * how the community is doing (four figures, then the smaller ones), and
 * the detail: activity, where players are (by the country of their
 * profile), the week ahead, reports, the staff, the server.
 */
export default function DashboardPage() {
  const overview = useApi<Overview>("/overview", { refetchInterval: 60000 });
  const metrics = useApi<Metrics>("/metrics", { refetchInterval: 60000 });
  const reports = useApi<{ reports: Report[] }>("/reports?status=open", { refetchInterval: 60000 });
  const audit = useApi<{ entries: AuditEntry[] }>("/audit", { refetchInterval: 60000 });
  const client = useQueryClient();
  // Every figure on the page, the small cards' too.
  const refresh = () => void client.refetchQueries({ type: "active" });
  return (
    <Loaded queries={[overview, metrics, reports, audit]}>
      {(o, m, rep, aud) => <Dashboard o={o} m={m} reports={rep.reports} audit={aud.entries} at={updatedAt(overview, metrics, reports, audit)} onRefresh={refresh} />}
    </Loaded>
  );
}

/** Games that ended in the hours [from, to), and how many of those hours
 * the samples hold. */
function gamesIn(hours: HourSample[], from: number, to: number): [number, number] {
  let games = 0;
  let n = 0;
  for (const h of hours) {
    if (h.hour >= from && h.hour < to) {
      games += h.games || 0;
      n += 1;
    }
  }
  return [games, n];
}

function Dashboard({ o, m, reports, audit, at, onRefresh }: { o: Overview; m: Metrics; reports: Report[]; audit: AuditEntry[]; at: number; onRefresh: () => void }) {
  const { t, tf, lang, fmtNum, fmtPct, ago } = useLocale();
  const me = useMe();
  const perRules = usePerRules();
  const open = o.stored.open_reports || 0;
  const hour = new Date().getHours();
  const hello = hour < 12 ? t("Good morning, {name}") : hour < 18 ? t("Good afternoon, {name}") : t("Good evening, {name}");
  const today = new Intl.DateTimeFormat(lang, { weekday: "long", day: "numeric", month: "long" }).format(new Date());

  const hours = m.metrics.hours || [];
  const label = (h: number) => String(new Date(h * 3600000).getHours()).padStart(2, "0") + "h";
  const title = (h: number) => new Intl.DateTimeFormat(lang, { weekday: "short", hour: "2-digit", minute: "2-digit" }).format(new Date(h * 3600000));
  // The last day of hourly samples (the lines), and the change of games
  // against the day before: whole hours only (the hour under way would make
  // the last day look slower), 23 and 23 since the server keeps 48 samples;
  // none when an hour is missing or the day before had too few games to
  // make a share mean something.
  const day = hours.slice(-24);
  const thisHour = Math.floor(m.now / 3600);
  const [gamesLast, hoursLast] = gamesIn(hours, thisHour - 23, thisHour);
  const [gamesBefore, hoursBefore] = gamesIn(hours, thisHour - 46, thisHour - 23);
  const gamesChange = hoursLast === 23 && hoursBefore === 23 && gamesBefore >= 5 ? ((gamesLast - gamesBefore) * 100) / gamesBefore : null;
  // The list holds the newest 200: the oldest only when it holds them all.
  const oldest = reports.length && reports.length >= open ? Math.min(...reports.map((r) => r.created_at)) : 0;

  return (
    <div className="dash-page">
      <PageHead title={hello.split("{name}").join(me.username)} sub={today.charAt(0).toUpperCase() + today.slice(1)}>
        <Updated at={at} onRefresh={onRefresh} />
      </PageHead>

      <NeedsAttention o={o} m={m} reports={reports} />

      <div className="kpis cols-4 section">
        <Kpi label={t("Online now")} value={fmtNum(o.online)} sub={perRules(o.online_by_rules)} icon={Users} tone="success" href="/admin/live"
          spark={day.length > 1 ? day.map((h) => h.peak_players) : undefined} title={t("The line: the most online at once, each hour of the last 24")} />
        <Kpi label={t("Games in 24 h")} value={fmtNum(o.stored.matches_24h)} icon={Trophy} tone="info" href="/admin/metrics"
          delta={gamesChange !== null ? <Delta value={Math.round(gamesChange * 10) / 10} pct pill title={t("Games ended in the last day, against the day before")} /> : null}
          sub={perRules(o.stored.matches_24h_by_rules) + " · " + tf("{n} in all", { n: fmtNum(o.stored.matches_total) })}
          spark={day.length > 1 ? day.map((h) => h.games) : undefined} title={t("The line: games that ended each hour of the last 24")} />
        <Kpi label={t("Active in 7 days")} value={fmtNum(o.stored.active_users_7d)} icon={Activity} tone="success" href="/admin/metrics"
          sub={o.stored.users ? (
            <>
              {fmtPct((o.stored.active_users_7d * 100) / o.stored.users) + " " + t("of the accounts")}
              <div className="dash-kpi-meter"><Meter value={o.stored.active_users_7d} max={o.stored.users} tone="success" label={t("Active in 7 days")} /></div>
            </>
          ) : null} />
        <Kpi label={t("Open reports")} value={fmtNum(open)} icon={Flag} tone={open ? "danger" : "success"} href="/admin/reports"
          sub={open ? (oldest ? tf("oldest {when}", { when: ago(oldest) }) : t("waiting for review")) : t("all caught up")} />
      </div>

      <FigureStrip o={o} m={m} />

      <div className="grid-main-side section">
        <div className="stack">
          <Card>
            <CardHead title={t("Activity in the last 48 hours")} sub={t("Players active each hour and the most online at once")} icon={ChartColumn} />
            <div className="card-body">
              {hours.some((h) => h.active > 0 || h.peak_players > 0) ? (
                <Chart labels={hours.map((h) => label(h.hour))} titles={hours.map((h) => title(h.hour))}
                  bars={{ values: hours.map((h) => h.active), name: t("Players active"), cls: "c-accent" }}
                  line={{ values: hours.map((h) => h.peak_players), name: t("Most online at once"), cls: "c-info" }} every={6} height={220} />
              ) : (
                <Empty icon={ChartColumn} title={t("No activity yet")} text={t("The server counts who is online every minute: the first hour shows up shortly.")} />
              )}
            </div>
          </Card>
          <WherePlayers />
        </div>
        <div className="stack dash-side">
          <ThisWeek />
          <OpenReports reports={reports} total={open} />
          <StaffActivity audit={audit} />
          <ServerHealth o={o} m={m} />
        </div>
      </div>
    </div>
  );
}
