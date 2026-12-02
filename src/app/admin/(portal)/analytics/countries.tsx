"use client";

import { Activity, ChevronDown, ChevronUp, CircleHelp, Crown, Globe, ListOrdered, ShieldCheck, Users, X } from "lucide-react";
import { useState } from "react";
import { PlatformDonut } from "@/admin/components/platform";
import { useLocale } from "@/admin/components/providers/locale";
import { Btn, Card, CardHead, DataTable, Empty, Flag, Kpi, Meter, Segmented, Updated, clickable } from "@/admin/components/ui/bits";
import { Loaded, updatedAt } from "@/admin/components/ui/loaded";
import { WorldMap, WorldMapLegend } from "@/admin/components/ui/world-map";
import { useApi, useQueryParams } from "@/admin/lib/hooks";
import type { CountryRow } from "@/admin/lib/types";
import { ShareCell, TabHead } from "./parts";

/** The figures of a country (the country in each player's profile, never
 * one worked out from where they connect). */
type Metric = "players" | "active_30d" | "active_7d" | "new_7d" | "online";
const METRICS: Metric[] = ["players", "active_30d", "active_7d", "new_7d", "online"];
/** The ranking's first rows; the rest on "Show all". */
const FIRST = 15;

const figure = (c: CountryRow | null | undefined, m: Metric) => (c ? Number(c[m] ?? 0) || 0 : 0);
const codeOf = (c: CountryRow) => c.country.toUpperCase();

/** Rows added up (the whole world, or the accounts without a country). */
function sumRows(rows: CountryRow[]): CountryRow {
  const out: CountryRow = { country: "", players: 0, new_7d: 0, online: 0, active_7d: 0, active_30d: 0, platforms: {} };
  const platforms: Record<string, number> = {};
  for (const r of rows) {
    out.players += r.players || 0;
    out.new_7d += r.new_7d || 0;
    out.online += r.online || 0;
    out.active_7d = (out.active_7d || 0) + (r.active_7d || 0);
    out.active_30d = (out.active_30d || 0) + (r.active_30d || 0);
    for (const [k, v] of Object.entries(r.platforms || {})) platforms[k] = (platforms[k] || 0) + (Number(v) || 0);
  }
  out.platforms = platforms;
  return out;
}

function useMetricNames(): Record<Metric, string> {
  const { t } = useLocale();
  return { players: t("Accounts"), active_30d: t("Active in 30 days"), active_7d: t("Active in 7 days"), new_7d: t("New in 7 days"), online: t("Online now") };
}

/**
 * Where players play from: by the country each player chose in their
 * profile (no location is ever worked out from an address). The world map
 * shaded by a figure, a country's figures beside it, and every country in a
 * ranking; the country and the figure chosen are kept in the address
 * (?tab=countries&country=BR&metric=active_30d).
 */
export function CountriesTab() {
  const { t } = useLocale();
  const q = useApi<{ countries: CountryRow[]; online: number }>("/analytics/countries", { refetchInterval: 60000 });
  return (
    <div className="stack">
      <TabHead title={t("Where players play from")}
        sub={
          <span className="geo-privacy">
            <ShieldCheck className="icon" aria-hidden />
            {t("By the country each player chose in their profile. No location is collected.")}
          </span>
        }>
        {q.data ? <Updated at={updatedAt(q)} onRefresh={() => void q.refetch()} /> : null}
      </TabHead>
      <Loaded queries={[q]}>{(d) => <Countries rows={d.countries} online={d.online} />}</Loaded>
    </div>
  );
}

function Countries({ rows, online }: { rows: CountryRow[]; online: number }) {
  const { t, tf, tn, fmtNum, fmtPct, countryName } = useLocale();
  const names = useMetricNames();
  const { get, set } = useQueryParams();
  const [all, setAll] = useState(false);

  // A server before 0.14.3 doesn't count the active players.
  const hasActivity = rows.some((r) => r.active_30d !== undefined);
  const metrics = METRICS.filter((m) => hasActivity || (m !== "active_30d" && m !== "active_7d"));
  // ?sort= is the older address's name for it.
  const asked = get("metric", get("sort", "players")) as Metric;
  const metric: Metric = metrics.includes(asked) ? asked : "players";

  const known = rows.filter((r) => r.country);
  const blank = rows.filter((r) => !r.country);
  const none = blank.length ? sumRows(blank) : null;
  const world = { ...sumRows(rows), online };
  const ranked = [...known].sort(
    (a, b) => figure(b, metric) - figure(a, metric) || b.players - a.players || countryName(a.country).localeCompare(countryName(b.country)),
  );
  const leader = figure(ranked[0], metric);
  const rankOf = (r: CountryRow) => (r.country && figure(r, metric) > 0 ? ranked.indexOf(r) + 1 : null);
  const values: Record<string, number> = {};
  for (const r of known) if (figure(r, metric) > 0) values[codeOf(r)] = figure(r, metric);
  const max = Math.max(0, ...Object.values(values));
  const pct = (n: number, of: number) => (of > 0 ? fmtPct((n * 100) / of, 1) : "—");
  // The country with the most accounts (not one with only guests online).
  const top = known.filter((r) => r.players > 0).sort((a, b) => b.players - a.players || figure(b, "active_30d") - figure(a, "active_30d"))[0];
  const given = world.players - (none?.players || 0);
  const onlineIn = known.filter((r) => r.online > 0).length;

  // The country chosen: a code, "none" for the accounts without one.
  const raw = get("country");
  const key = raw ? (raw.toLowerCase() === "none" ? "" : raw.toUpperCase()) : null;
  const chosen = key === null ? null : key === "" ? none : known.find((r) => codeOf(r) === key) || null;
  const chosenCode = chosen && key ? key : null;

  const choose = (code: string | null, fromList = false) => {
    set({ country: code === null ? null : code === "" ? "none" : code });
    // Chosen in the ranking with the panel out of sight (a phone, a long
    // list): bring the panel into view.
    if (fromList && code !== null) {
      requestAnimationFrame(() => {
        const el = document.getElementById("geo-panel");
        if (!el) return;
        const r = el.getBoundingClientRect();
        if (r.bottom < 120 || r.top > window.innerHeight - 120) el.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    }
  };

  const pickMetric = (v: Metric) => set({ metric: v === "players" ? null : v, sort: null });

  const shown = all ? ranked : ranked.slice(0, FIRST);
  if (!all && chosen && chosen.country && !shown.includes(chosen)) shown.push(chosen);
  const list = none ? [...shown, none] : shown;

  return (
    <>
      <div className="kpis cols-4">
        <Kpi label={t("Countries")} value={fmtNum(known.filter((r) => r.players > 0).length)} icon={Globe} tone="info"
          sub={
            <>
              {tf("Profile country given by {n} of {total} accounts", { n: fmtNum(given), total: fmtNum(world.players) })}
              <span className="geo-kpi-meter"><Meter value={given} max={world.players} tone="info" label={t("Accounts with a country")} /></span>
            </>
          } />
        <Kpi label={t("Top country")} icon={Crown} tone="accent"
          value={top ? <span className="geo-kpi-country"><Flag code={top.country} /><span className="ellipsis">{countryName(top.country)}</span></span> : "—"}
          sub={top ? tn(top.players, "{n} account", "{n} accounts") + " · " + tf("{share} of all", { share: pct(top.players, world.players) }) : t("Nobody chose a country yet")} />
        {hasActivity ? (
          <Kpi label={t("Active in 30 days")} value={fmtNum(world.active_30d)} icon={Activity} tone="success"
            sub={tf("{share} of the accounts · {n} in 7 days", { share: pct(figure(world, "active_30d"), world.players), n: fmtNum(world.active_7d) })} />
        ) : (
          <Kpi label={t("New in 7 days")} value={fmtNum(world.new_7d)} icon={Activity} tone="success" />
        )}
        <Kpi label={t("Online now")} value={fmtNum(online)} icon={Users} tone="success" sub={tn(onlineIn, "in {n} country", "in {n} countries")} />
      </div>

      <Card className="geo-map-card">
        <CardHead title={t("World map")} sub={t("Choose a country on the map or in the ranking")} icon={Globe}>
          <div className="geo-metric">
            <Segmented<Metric> name={t("Show")} value={metric} onChange={pickMetric} options={metrics.map((m) => [m, names[m]])} />
          </div>
          {/* A phone: the same choice, in a list (five buttons don't fit). */}
          <select className="select geo-metric-select" aria-label={t("Show")} value={metric} onChange={(e) => pickMetric(e.target.value as Metric)}>
            {metrics.map((m) => <option key={m} value={m}>{names[m]}</option>)}
          </select>
        </CardHead>
        <div className="geo-map-grid">
          <div className="geo-map-col">
            <div className="geo-map-wrap">
              <WorldMap values={values} label={names[metric]} selected={chosenCode} onSelect={(c) => choose(c)}
                tip={(code) => {
                  const r = known.find((x) => codeOf(x) === code);
                  return r ? metrics.filter((m) => m !== metric).map((m) => ({ name: names[m], value: fmtNum(figure(r, m)) })) : [];
                }} />
              {max > 0 ? null : (
                <div className="geo-map-empty">
                  <b>{metric === "online" ? t("Nobody online now") : t("Nobody yet")}</b>
                  {metric === "online" && hasActivity ? <span>{t("Choose “Active in 30 days” to see the countries of recent players.")}</span> : null}
                </div>
              )}
            </div>
            <WorldMapLegend max={max}>
              <span className="geo-legend-what">{names[metric]}</span>
            </WorldMapLegend>
          </div>
          <div className="geo-panel" id="geo-panel">
            <CountryPanel row={chosen ?? world} kind={chosen ? (chosen.country ? "country" : "none") : "world"} rank={chosen ? rankOf(chosen) : null}
              count={ranked.filter((r) => figure(r, metric) > 0).length} countries={known.filter((r) => r.players > 0).length}
              world={world} metric={metric} metrics={metrics} hasActivity={hasActivity} onClose={() => choose(null)} />
          </div>
        </div>
      </Card>

      <Card>
        <CardHead title={t("Ranking")} sub={tf("By “{metric}” · choose a row to see the country", { metric: names[metric] })} icon={ListOrdered}>
          <span className="geo-count">{tn(known.length, "{n} country", "{n} countries")}</span>
        </CardHead>
        {list.length ? (
          <DataTable cards={false} className="geo-rank-table"
            headers={[
              t("Country"),
              ...metrics.map((m) => ({ label: names[m], cls: "num" + (m === metric ? " geo-on" : "") })),
              { label: t("Share"), cls: "geo-share-h", text: t("Share") },
            ]}>
            {list.map((r) => {
              const code = r.country ? codeOf(r) : "";
              const on = chosen === r;
              const rank = rankOf(r);
              const v = figure(r, metric);
              const label = r.country ? countryName(r.country) : t("Not given");
              return (
                <tr key={code || "none"} className={"click" + (on ? " sel" : "") + (r.country ? "" : " geo-none-row")} aria-current={on ? "true" : undefined}
                  {...clickable(() => choose(on ? null : code, true))}>
                  <td>
                    <span className="geo-cty">
                      <span className="geo-rank">{rank ?? "–"}</span>
                      {r.country ? <Flag code={r.country} /> : <CircleHelp className="icon geo-none-icon" aria-hidden />}
                      <span className="ellipsis" title={r.country ? undefined : t("No country in the profile")}>{label}</span>
                    </span>
                  </td>
                  {metrics.map((m) => (
                    <td key={m} className={"num" + (m === metric ? " geo-on" : "")}>
                      {figure(r, m) ? fmtNum(figure(r, m)) : <span className="faint">0</span>}
                    </td>
                  ))}
                  <td>
                    <ShareCell value={v} max={leader} text={pct(v, figure(world, metric))} label={label + ": " + pct(v, figure(world, metric))} />
                  </td>
                </tr>
              );
            })}
          </DataTable>
        ) : (
          <Empty icon={Globe} title={t("Nobody yet")} text={t("Countries show up here once players choose one in their profile.")} />
        )}
        {ranked.length > FIRST ? (
          <div className="card-foot geo-foot">
            <Btn kind="sm ghost" icon={all ? ChevronUp : ChevronDown} label={all ? t("Show fewer") : tf("Show all {n}", { n: fmtNum(ranked.length) })} onClick={() => setAll(!all)} />
          </div>
        ) : null}
      </Card>
    </>
  );
}

/** The figures of the country chosen (or of every country, or of the
 * accounts with none): its five numbers, its share, how many still play,
 * and what the players active in 30 days play on. */
function CountryPanel({ row, kind, rank, count, countries, world, metric, metrics, hasActivity, onClose }: {
  row: CountryRow;
  kind: "world" | "country" | "none";
  rank: number | null;
  count: number;
  countries: number;
  world: CountryRow;
  metric: Metric;
  metrics: Metric[];
  hasActivity: boolean;
  onClose: () => void;
}) {
  const { t, tf, fmtNum, fmtPct, countryName } = useLocale();
  const names = useMetricNames();
  const pct = (n: number, of: number) => (of > 0 ? fmtPct((n * 100) / of, 1) : "—");
  const active = figure(row, "active_30d");
  const title = kind === "world" ? t("All countries") : kind === "none" ? t("Not given") : countryName(row.country);
  const sub =
    kind === "world"
      ? tf("{n} countries · by profile country", { n: fmtNum(countries) })
      : kind === "none"
        ? t("No country in the profile")
        : rank
          ? tf("#{rank} of {count}", { rank, count }) + " · " + names[metric]
          : names[metric] + ": 0";
  return (
    <div className="geo-panel-inner">
      <div className="geo-panel-head">
        <span className={"geo-panel-mark" + (kind === "country" ? " flag" : "")} aria-hidden>
          {kind === "country" ? <Flag code={row.country} /> : kind === "none" ? <CircleHelp className="icon" /> : <Globe className="icon" />}
        </span>
        <div className="geo-panel-title" aria-live="polite">
          <h3 className="ellipsis">{title}</h3>
          <div className="geo-panel-sub">{sub}</div>
        </div>
        {kind === "world" ? null : <Btn label={t("Back to all countries")} icon={X} iconOnly kind="sm ghost" onClick={onClose} />}
      </div>

      <div className="geo-figs">
        {metrics.map((m) => (
          <div key={m} className={"geo-fig" + (m === metric ? " on" : "")}>
            <b>{fmtNum(figure(row, m))}</b>
            <span>{names[m]}</span>
          </div>
        ))}
        <div className="geo-fig">
          <b>{kind === "world" ? fmtNum(countries) : pct(row.players, world.players)}</b>
          <span>{kind === "world" ? t("Countries") : t("Of all accounts")}</span>
        </div>
      </div>

      {hasActivity ? (
        <div className="geo-ratio">
          <div className="geo-ratio-top">
            <span>{t("Played in the last 30 days")}</span>
            <b>{pct(active, row.players)}</b>
          </div>
          <Meter value={active} max={row.players} tone="success" label={t("Played in the last 30 days")} />
          <div className="geo-ratio-sub">
            {row.players === 1
              ? tf("{n} of {total} account", { n: fmtNum(active), total: fmtNum(row.players) })
              : tf("{n} of {total} accounts", { n: fmtNum(active), total: fmtNum(row.players) })}
          </div>
        </div>
      ) : null}

      {hasActivity ? (
        <div className="geo-panel-section">
          <div className="geo-panel-label">{t("What the players active in 30 days play on")}</div>
          {active > 0 ? <PlatformDonut counts={row.platforms} totalLabel={t("active")} /> : <span className="faint">{t("Nobody played in the last 30 days")}</span>}
        </div>
      ) : null}
    </div>
  );
}
