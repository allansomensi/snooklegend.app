"use client";

import {
  Activity, ArrowRight, ChartColumn, ChartNoAxesCombined, Clock, Download, Filter, Gamepad2, Globe, ListOrdered, Trophy, Undo2, Users, Wallet,
} from "lucide-react";
import Link from "@/admin/components/link";
import { useLocale } from "@/admin/components/providers/locale";
import { AlertBox, Card, CardHead, Country, DataTable, Delta, Empty, Kpi, Meter, PageHead, Updated, usePerRules } from "@/admin/components/ui/bits";
import { BarList, Chart } from "@/admin/components/ui/charts";
import { Loaded, updatedAt } from "@/admin/components/ui/loaded";
import { useApi, useIsAdmin } from "@/admin/lib/hooks";
import { gamesByRules } from "@/admin/lib/rules";
import type { Metrics } from "@/admin/lib/types";
import "@/admin/styles/business.css";
import "@/admin/styles/analytics.css";

export default function MetricsPage() {
  const q = useApi<Metrics>("/metrics", { refetchInterval: 60000 });
  return <Loaded queries={[q]}>{(d) => <MetricsView d={d} at={updatedAt(q)} onRefresh={() => void q.refetch()} />}</Loaded>;
}

/** The average of a day's figure over `n` days ending `ago` days back. */
function average(days: [number, number, number][], k: 1 | 2, n: number, ago = 0) {
  const part = days.slice(Math.max(0, days.length - ago - n), days.length - ago);
  return part.length ? part.reduce((a, x) => a + (x[k] || 0), 0) / part.length : 0;
}

function MetricsView({ d, at, onRefresh }: { d: Metrics; at: number; onRefresh: () => void }) {
  const { t, tf, tn, lang, fmtNum, fmtPct, fmtDay, fmtDayLong, money } = useLocale();
  const perRules = usePerRules();
  const admin = useIsAdmin();
  const m = d.metrics;
  const q = d.queue;
  const hours = m.hours || [];
  const hourLabel = (h: number) => String(new Date(h * 3600000).getHours()).padStart(2, "0") + "h";
  const hourTitle = (h: number) => new Intl.DateTimeFormat(lang, { weekday: "short", hour: "2-digit", minute: "2-digit" }).format(new Date(h * 3600000));
  const hourLabels = hours.map((h) => hourLabel(h.hour));
  const hourTitles = hours.map((h) => hourTitle(h.hour));
  const dec = (v: number) => new Intl.NumberFormat(lang, { maximumFractionDigits: 1 }).format(v);

  const today = Math.floor(d.now / 86400);
  const days = Array.from({ length: 30 }, (_, k) => today - 29 + k);
  const currencies = [...new Set(m.revenue_days.map((r) => r[1]))].filter((c) => c !== "msstore").sort();
  const recent = q.recent || [];
  // The last 7 days against the 7 before them.
  const players7 = average(m.days, 1, 7);
  const games7 = average(m.days, 2, 7);
  const playersBefore = average(m.days, 1, 7, 7);
  const gamesBefore = average(m.days, 2, 7, 7);
  const change = (now: number, before: number) => (before > 0 ? <Delta value={((now - before) * 100) / before} pct pill title={t("Against the 7 days before")} /> : undefined);
  const f = m.funnel;
  const countries = d.countries || [];
  const totalActive = countries.reduce((a, c) => a + c[1], 0);
  // The countries past the first ten (the accounts without one aren't a country).
  const moreCountries = countries.slice(10).filter(([c]) => c).length;
  const level = (x: number | null | undefined) => (x === null || x === undefined ? "h0" : x >= 40 ? "h4" : x >= 25 ? "h3" : x >= 12 ? "h2" : x > 0 ? "h1" : "h0");
  const pct = (x: number | null | undefined) => <td className={"hcell " + level(x)}>{x === null || x === undefined ? "—" : fmtPct(x, 0)}</td>;
  const longest = q.waiting.reduce((a, w) => Math.max(a, w.secs), 0);
  const cohorts = m.cohorts || [];

  const funnelStep = (label: string, n: number, before?: number) => (
    <div className="f-step">
      <div className="f-top">
        <span>{label}</span>
        <b className="num">{fmtNum(n) + (f[0] ? " · " + fmtPct((n * 100) / f[0], 0) : "")}</b>
      </div>
      <div className="f-track" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={f[0] || 0} aria-valuenow={n}>
        <div className="f-fill" style={{ width: (f[0] ? Math.max(n ? 2 : 0, (n * 100) / f[0]) : 0) + "%" }} />
      </div>
      {before !== undefined ? (
        <span className="geo-f-note">{before > 0 ? tf("{pct} of the step before", { pct: fmtPct((n * 100) / before, 0) }) : "—"}</span>
      ) : null}
    </div>
  );
  const back = (label: string, x: number, hint: string) => (
    <div className="geo-back">
      <div className="geo-back-top">
        <span>{label}</span>
        <b>{fmtPct(x)}</b>
      </div>
      <Meter value={x} max={100} tone="success" label={label} />
      <span className="geo-back-hint">{hint}</span>
    </div>
  );

  return (
    <div className="stack">
      <PageHead title={t("Metrics")} sub={t("How many play, how long they stay, what they pay · refreshes every minute")}>
        <Updated at={at} onRefresh={onRefresh} />
        <Link className="btn" href="/admin/analytics"><ChartNoAxesCombined className="icon" aria-hidden />{t("Analytics")}</Link>
        {admin ? <Link className="btn" href="/admin/exports?kind=daily"><Download className="icon" aria-hidden />{t("Export CSV")}</Link> : null}
      </PageHead>
      {d.draining ? <AlertBox tone="warning" title={t("The server is restarting")} text={t("No new games start; the games in progress move to the next server.")} /> : null}

      <div className="kpis cols-4">
        <Kpi label={t("Online now")} value={fmtNum(d.online)} sub={perRules(d.online_by_rules)} icon={Users} tone="success" href="/admin/live" />
        <Kpi label={t("Games now")} value={fmtNum(d.games)} icon={Gamepad2} tone="info"
          sub={q.size ? tf("{n} in the queue", { n: fmtNum(q.size) }) : t("nobody waiting")} />
        <Kpi label={t("Players per day")} value={dec(players7)} delta={change(players7, playersBefore)} sub={t("average of the last 7 days")} icon={Activity} tone="accent"
          spark={m.days.length > 1 ? m.days.map((x) => x[1]) : undefined} />
        <Kpi label={t("Games per day")} value={dec(games7)} delta={change(games7, gamesBefore)} sub={t("average of the last 7 days")} icon={Trophy} tone="warning"
          spark={m.days.length > 1 ? m.days.map((x) => x[2]) : undefined} />
      </div>

      <Card>
        <CardHead title={t("Players and games, day by day")} sub={t("The last 30 days")} icon={ChartColumn} />
        <div className="card-body">
          {m.days.some((x) => x[1] > 0 || x[2] > 0) ? (
            <Chart labels={m.days.map((x) => fmtDay(x[0]))} titles={m.days.map((x) => fmtDayLong(x[0]))}
              bars={{ values: m.days.map((x) => x[1]), name: t("Players active"), cls: "c-accent" }}
              line={{ values: m.days.map((x) => x[2]), name: t("Games"), cls: "c-success" }} />
          ) : (
            <Empty icon={ChartColumn} title={t("Nobody played in the last 30 days")} />
          )}
        </div>
      </Card>

      <div className="grid-2">
        <Card>
          <CardHead title={t("Players by hour")} sub={t("The last 48 hours")} icon={Users} />
          <div className="card-body">
            {hours.some((h) => h.peak_players > 0 || h.active > 0) ? (
              <Chart labels={hourLabels} titles={hourTitles} width={560} every={8}
                bars={{ values: hours.map((h) => h.active), name: t("Players active"), cls: "c-accent" }}
                line={{ values: hours.map((h) => h.peak_players), name: t("Most online at once"), cls: "c-info" }} />
            ) : (
              <Empty icon={ChartColumn} title={t("No samples yet")} text={t("The server counts who is online every minute: the first hour shows up shortly.")} />
            )}
          </div>
        </Card>
        <Card>
          <CardHead title={t("Games by hour")} sub={t("The last 48 hours")} icon={Activity} />
          <div className="card-body">
            {hours.some((h) => h.games > 0 || h.peak_games > 0) ? (
              <Chart labels={hourLabels} titles={hourTitles} width={560} every={8}
                bars={{ values: hours.map((h) => h.games), name: t("Games finished"), cls: "c-success" }}
                line={{ values: hours.map((h) => h.peak_games), name: t("Most games at once"), cls: "c-info" }} />
            ) : (
              <Empty icon={Activity} title={t("No games in the last 48 hours")} />
            )}
          </div>
        </Card>
      </div>

      <div className="grid-2">
        <Card>
          <CardHead title={t("From account to player")} sub={t("Accounts made in the last 30 days")} icon={Filter} />
          <div className="card-body funnel geo-funnel">
            {funnelStep(t("Accounts made"), f[0])}
            {funnelStep(t("Played a game"), f[1], f[0])}
            {funnelStep(t("Played five games"), f[2], f[1])}
          </div>
          <div className="card-foot geo-note">{t("Installs are not counted: the game sends nothing before signing in.")}</div>
        </Card>
        <Card>
          <CardHead title={t("Who comes back")} sub={t("Back on day N: active exactly N days after the account was made")} icon={Undo2} />
          <div className="card-body geo-backs">
            {back(t("Back the next day"), m.retention_d1, t("Day 1"))}
            {back(t("Back after 7 days"), m.retention_d7, t("Day 7"))}
            {back(t("Back after 30 days"), m.retention_d30, t("Day 30"))}
          </div>
        </Card>
      </div>

      <Card>
        <CardHead title={t("Who comes back, by week of sign-up")} sub={t("The share of each week's new accounts active again on day 1, 7 and 30")} icon={Users} />
        {cohorts.length ? (
          <DataTable className="heat geo-cohorts" cards={false} headers={[t("Accounts made"), { label: t("Accounts"), cls: "num" }, { label: t("Day 1"), cls: "geo-center" }, { label: t("Day 7"), cls: "geo-center" }, { label: t("Day 30"), cls: "geo-center" }]}>
            {cohorts.map((c) => (
              <tr key={c.first_day} className={c.accounts ? undefined : "dim"}>
                <td className="nowrap">{fmtDay(c.first_day) + " – " + fmtDay(c.first_day + 6)}</td>
                <td className="num">{c.accounts ? fmtNum(c.accounts) : <span className="faint">0</span>}</td>
                {pct(c.d1)}
                {pct(c.d7)}
                {pct(c.d30)}
              </tr>
            ))}
          </DataTable>
        ) : (
          <Empty icon={Users} title={t("No accounts yet")} />
        )}
        <div className="card-foot geo-note">{t("A dash: too soon to tell (the day hasn't come yet for that week).")}</div>
      </Card>

      <div className="grid-2">
        <Card>
          <CardHead title={t("Where players play from")} sub={t("Active in 30 days · by the country in each player's profile")} icon={Globe}>
            <Link className="btn sm ghost" href="/admin/analytics?tab=countries&metric=active_30d">{t("All countries")}<ArrowRight className="icon" aria-hidden /></Link>
          </CardHead>
          <div className="card-body geo-bl">
            {countries.length ? (
              <BarList
                rows={countries.slice(0, 10).map(([c, n]) => ({ key: c, label: <Country code={c} />, value: n }))}
                format={(v) => fmtNum(v) + (totalActive ? " · " + fmtPct((v * 100) / totalActive, 0) : "")}
              />
            ) : (
              <Empty compact icon={Globe} title={t("Nobody yet")} />
            )}
          </div>
          {moreCountries ? (
            <div className="card-foot geo-note">
              {tn(moreCountries, "And {n} more country", "And {n} more countries")}
            </div>
          ) : null}
        </Card>
        <Card>
          <CardHead title={t("“Play now”: the latest waits")} sub={t("Each pairing counts both players")} icon={ListOrdered} />
          <div className="card-body stack tight">
            <div className="stats-row">
              <div>
                <b>{fmtNum(q.size)}</b>
                <span>{t("In the queue")}</span>
              </div>
              <div>
                <b>{tf("{s} s", { s: fmtNum(q.median_wait_secs) })}</b>
                <span>{t("Median wait")}</span>
              </div>
              <div>
                <b>{tf("{s} s", { s: fmtNum(Math.round(q.avg_wait_secs)) })}</b>
                <span>{t("Average wait")}</span>
              </div>
              <div>
                <b>{fmtNum(q.pairs)}</b>
                <span>{t("Pairings")}</span>
              </div>
            </div>
            {q.size ? <div className="hint">{perRules(gamesByRules(q.waiting)) + " · " + tf("longest {s} s", { s: fmtNum(longest) })}</div> : null}
            {recent.length ? (
              <Chart labels={recent.map(() => "")} titles={recent.map((_, k) => tf("Pairing {n} of the latest {total}", { n: k + 1, total: recent.length }))}
                bars={{ values: recent, name: t("Wait (seconds)"), cls: "c-accent" }} every={0} height={140} width={560} unit=" s" />
            ) : (
              <Empty compact icon={Clock} title={t("Nobody paired yet")} text={t("Nobody has been paired by “Play now” since the server started.")} />
            )}
          </div>
        </Card>
      </div>

      {currencies.length ? (
        <div className="stack">
          <div className="section-head geo-section-head">
            <h2>{t("Revenue by day")}</h2>
            <span className="sub">{t("The last 30 days · test payments left out")}</span>
          </div>
          <div className="grid-2">
            {currencies.map((cur) => {
              const by = new Map(m.revenue_days.filter((r) => r[1] === cur).map((r) => [r[0], r[2]]));
              const total = m.revenue.find((r) => r[0] === cur) || [cur, 0, 0];
              return (
                <Card key={cur}>
                  <CardHead title={cur.toUpperCase()} sub={money(total[1], cur) + " · " + tn(total[2], "{n} payment", "{n} payments")} icon={Wallet} />
                  <div className="card-body">
                    <Chart labels={days.map(fmtDay)} titles={days.map(fmtDayLong)} height={190} width={520}
                      bars={{ values: days.map((day) => (by.get(day) || 0) / 100), name: t("Revenue"), cls: "c-success",
                        format: (v) => new Intl.NumberFormat(lang, { maximumFractionDigits: 2 }).format(v) }} />
                  </div>
                </Card>
              );
            })}
          </div>
        </div>
      ) : null}
    </div>
  );
}
