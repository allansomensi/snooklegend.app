<script lang="ts">
  import { Activity, ChartColumn, Flag, Trophy, Users } from "@lucide/svelte";
  import { useQueryClient } from "@tanstack/svelte-query";
  import FigureStrip from "#lib/components/dashboard/FigureStrip.svelte";
  import NeedsAttention from "#lib/components/dashboard/NeedsAttention.svelte";
  import OpenReports from "#lib/components/dashboard/OpenReports.svelte";
  import ServerHealth from "#lib/components/dashboard/ServerHealth.svelte";
  import StaffActivity from "#lib/components/dashboard/StaffActivity.svelte";
  import ThisWeek from "#lib/components/dashboard/ThisWeek.svelte";
  import WherePlayers from "#lib/components/dashboard/WherePlayers.svelte";
  import { locale } from "#lib/locale.svelte.ts";
  import { apiQuery } from "#lib/query.svelte.ts";
  import { session } from "#lib/session.svelte.ts";
  import "#lib/styles/dashboard.css";
  import type { AuditEntry, HourSample, Metrics, Overview, Report } from "#lib/types.ts";
  import Card from "#lib/ui/Card.svelte";
  import CardHead from "#lib/ui/CardHead.svelte";
  import Chart from "#lib/ui/charts/Chart.svelte";
  import Delta from "#lib/ui/Delta.svelte";
  import Empty from "#lib/ui/Empty.svelte";
  import Kpi from "#lib/ui/Kpi.svelte";
  import Loaded from "#lib/ui/Loaded.svelte";
  import Meter from "#lib/ui/Meter.svelte";
  import PageHead from "#lib/ui/PageHead.svelte";
  import Updated from "#lib/ui/Updated.svelte";
  import { updatedAt } from "#lib/updated.ts";
  import { perRules } from "#lib/words.ts";

  /**
   * The first page a staff member sees. It answers, top to bottom: is
   * everything fine and what needs me now (one list, the most serious first),
   * how the community is doing (four figures, then the smaller ones), and
   * the detail: activity, where players are (by the country of their
   * profile), the week ahead, reports, the staff, the server.
   */
  const { t, tf, fmtNum, fmtPct, ago } = locale;
  const every = () => ({ refetchInterval: 60_000 });
  const overview = apiQuery<Overview>(() => "/overview", every);
  const metrics = apiQuery<Metrics>(() => "/metrics", every);
  const reports = apiQuery<{ reports: Report[] }>(() => "/reports?status=open", every);
  const audit = apiQuery<{ entries: AuditEntry[] }>(() => "/audit", every);
  const client = useQueryClient();
  // Every figure on the page, the small cards' too.
  const refresh = () => void client.refetchQueries({ type: "active" });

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

  const hello = $derived.by(() => {
    const hour = new Date().getHours();
    const words = hour < 12 ? t("Good morning, {name}") : hour < 18 ? t("Good afternoon, {name}") : t("Good evening, {name}");
    return words.split("{name}").join(session.me?.username ?? "");
  });
  const today = $derived.by(() => {
    const s = new Intl.DateTimeFormat(locale.lang, { weekday: "long", day: "numeric", month: "long" }).format(new Date());
    return s.charAt(0).toUpperCase() + s.slice(1);
  });
  const label = (h: number) => String(new Date(h * 3_600_000).getHours()).padStart(2, "0") + "h";
  const title = (h: number) => new Intl.DateTimeFormat(locale.lang, { weekday: "short", hour: "2-digit", minute: "2-digit" }).format(new Date(h * 3_600_000));

  /** The change of games in the last day against the day before: whole
   * hours only (the hour under way would make the last day look slower), 23
   * and 23 since the server keeps 48 samples; none when an hour is missing
   * or the day before had too few games to make a share mean something. */
  function gamesChange(m: Metrics): number | null {
    const hours = m.metrics.hours || [];
    const thisHour = Math.floor(m.now / 3600);
    const [last, hoursLast] = gamesIn(hours, thisHour - 23, thisHour);
    const [before, hoursBefore] = gamesIn(hours, thisHour - 46, thisHour - 23);
    return hoursLast === 23 && hoursBefore === 23 && before >= 5 ? ((last - before) * 100) / before : null;
  }

  /** The oldest open report: the list holds the newest 200, so only when it holds them all. */
  const oldestOf = (list: Report[], open: number) => (list.length && list.length >= open ? Math.min(...list.map((r) => r.created_at)) : 0);
</script>

<Loaded queries={[overview, metrics, reports, audit]}>
  {#snippet children([o, m, rep, aud])}
    {@const open = o.stored.open_reports || 0}
    {@const hours = m.metrics.hours || []}
    {@const day = hours.slice(-24)}
    {@const change = gamesChange(m)}
    {@const oldest = oldestOf(rep.reports, open)}
    <div class="dash-page">
      <PageHead title={hello} sub={today}>
        <Updated at={updatedAt(overview, metrics, reports, audit)} onRefresh={refresh} />
      </PageHead>

      <NeedsAttention {o} {m} reports={rep.reports} />

      <div class="kpis cols-4 section">
        <Kpi label={t("Online now")} value={fmtNum(o.online)} sub={perRules(o.online_by_rules)} icon={Users} tone="success" href="/live"
          spark={day.length > 1 ? day.map((h) => h.peak_players) : undefined} title={t("The line: the most online at once, each hour of the last 24")} />
        <Kpi label={t("Games in 24 h")} value={fmtNum(o.stored.matches_24h)} icon={Trophy} tone="info" href="/metrics"
          delta={change !== null ? gamesDelta : undefined}
          sub={perRules(o.stored.matches_24h_by_rules) + " · " + tf("{n} in all", { n: fmtNum(o.stored.matches_total) })}
          spark={day.length > 1 ? day.map((h) => h.games) : undefined} title={t("The line: games that ended each hour of the last 24")} />
        <Kpi label={t("Active in 7 days")} value={fmtNum(o.stored.active_users_7d)} icon={Activity} tone="success" href="/metrics"
          sub={o.stored.users ? activeShare : undefined} />
        <Kpi label={t("Open reports")} value={fmtNum(open)} icon={Flag} tone={open ? "danger" : "success"} href="/reports"
          sub={open ? (oldest ? tf("oldest {when}", { when: ago(oldest) }) : t("waiting for review")) : t("all caught up")} />
      </div>

      {#snippet gamesDelta()}
        <Delta value={Math.round((change ?? 0) * 10) / 10} pct pill title={t("Games ended in the last day, against the day before")} />
      {/snippet}
      {#snippet activeShare()}
        {fmtPct((o.stored.active_users_7d * 100) / o.stored.users) + " " + t("of the accounts")}
        <div class="dash-kpi-meter"><Meter value={o.stored.active_users_7d} max={o.stored.users} tone="success" label={t("Active in 7 days")} /></div>
      {/snippet}

      <FigureStrip {o} {m} />

      <div class="grid-main-side section">
        <div class="stack">
          <Card>
            <CardHead title={t("Activity in the last 48 hours")} sub={t("Players active each hour and the most online at once")} icon={ChartColumn} />
            <div class="card-body">
              {#if hours.some((h) => h.active > 0 || h.peak_players > 0)}
                <Chart labels={hours.map((h) => label(h.hour))} titles={hours.map((h) => title(h.hour))}
                  bars={{ values: hours.map((h) => h.active), name: t("Players active"), cls: "c-accent" }}
                  line={{ values: hours.map((h) => h.peak_players), name: t("Most online at once"), cls: "c-info" }} every={6} height={220} />
              {:else}
                <Empty icon={ChartColumn} title={t("No activity yet")} text={t("The server counts who is online every minute: the first hour shows up shortly.")} />
              {/if}
            </div>
          </Card>
          <WherePlayers />
        </div>
        <div class="stack dash-side">
          <ThisWeek />
          <OpenReports reports={rep.reports} total={open} />
          <StaffActivity audit={aud.entries} />
          <ServerHealth {o} {m} />
        </div>
      </div>
    </div>
  {/snippet}
</Loaded>
