"use client";

import { ArrowRight, Globe, RefreshCw } from "lucide-react";
import Link from "@/admin/components/link";
import { useState } from "react";
import { useLocale } from "@/admin/components/providers/locale";
import { Btn, Card, CardHead, Empty, Flag, Meter, Segmented } from "@/admin/components/ui/bits";
import { WorldMap, WorldMapLegend } from "@/admin/components/ui/world-map";
import { useApi } from "@/admin/lib/hooks";
import type { CountryRow } from "@/admin/lib/types";

type Measure = "online" | "active_30d" | "players";

const value = (c: CountryRow, k: Measure) => (k === "active_30d" ? c.active_30d ?? 0 : c[k]) || 0;

/**
 * Players by country: the world shaded by the country each player chose in
 * their profile (never worked out from an address), online now, active in
 * the last 30 days or every account, with the first five countries beside.
 * The shares are of the players whose profile has a country (as the map's
 * tip counts them); those without one are said under the list.
 */
export function WherePlayers() {
  const { t, tn, fmtNum, fmtPct, countryName } = useLocale();
  const q = useApi<{ countries: CountryRow[]; online: number }>("/analytics/countries", { refetchInterval: 60000 });
  const [chosen, setChosen] = useState<Measure | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const d = q.data;
  const rows = d?.countries || [];
  const anyoneOnline = rows.some((c) => c.online > 0);
  const measure: Measure = chosen ?? (anyoneOnline ? "online" : "active_30d");
  const names: Record<Measure, string> = { online: t("Online now"), active_30d: t("Active in 30 days"), players: t("Accounts") };

  const known = rows.filter((c) => c.country);
  const values: Record<string, number> = {};
  for (const c of known) if (value(c, measure) > 0) values[c.country.toUpperCase()] = value(c, measure);
  const total = known.reduce((a, c) => a + value(c, measure), 0);
  const unknown = rows.filter((c) => !c.country).reduce((a, c) => a + value(c, measure), 0);
  const ranked = known.filter((c) => value(c, measure) > 0).sort((a, b) => value(b, measure) - value(a, measure) || b.players - a.players);
  const top = ranked.slice(0, 5);
  // A country chosen stays chosen while it has players in the measure shown.
  const sel = selected && values[selected] > 0 ? selected : null;
  const pickedAt = sel ? ranked.findIndex((c) => c.country.toUpperCase() === sel) : -1;
  const extra = pickedAt >= 5 ? ranked[pickedAt] : null;
  const max = Math.max(0, ...Object.values(values));
  const share = (n: number) => (total > 0 ? fmtPct((n * 100) / total, 1) : "—");
  const byCode = (code: string) => known.find((c) => c.country.toUpperCase() === code);
  const pick = (code: string | null) => setSelected(code && code === sel ? null : code);

  const line = (c: CountryRow, rank: number) => {
    const code = c.country.toUpperCase();
    const v = value(c, measure);
    return (
      <li key={code}>
        <button type="button" className={"dash-geo-row" + (sel === code ? " on" : "")} aria-pressed={sel === code} onClick={() => pick(code)}>
          <span className="dash-geo-rank num">{rank}</span>
          <span className="dash-geo-name">
            <Flag code={code} />
            <span className="ellipsis">{countryName(code)}</span>
          </span>
          <span className="dash-geo-meter">
            <Meter value={v} max={ranked[0] ? value(ranked[0], measure) : 1} label={countryName(code) + ": " + share(v)} />
          </span>
          <span className="dash-geo-value num">{fmtNum(v)}</span>
          <span className="dash-geo-share num">{share(v)}</span>
        </button>
      </li>
    );
  };

  return (
    <Card className="dash-geo">
      <CardHead title={t("Players by country")} sub={t("By the country in each player's profile")} icon={Globe}>
        <Segmented<Measure> name={t("Show")} value={measure} onChange={(v) => setChosen(v)}
          options={[["online", names.online], ["active_30d", names.active_30d], ["players", names.players]]} />
      </CardHead>
      {!d ? (
        <div className="card-body">
          {q.isError ? (
            <div className="dash-geo-error">
              <Empty icon={Globe} title={t("The countries couldn't be loaded.")} compact />
              <Btn label={t("Try again")} kind="sm" icon={RefreshCw} onClick={() => void q.refetch()} />
            </div>
          ) : (
            <div className="skeleton wmap-loading" aria-busy="true" aria-label={t("Loading…")} />
          )}
        </div>
      ) : (
        <div className="card-body dash-geo-body">
          <div className="dash-geo-grid">
            <div className="dash-geo-map">
              <WorldMap values={values} label={names[measure]} selected={sel} onSelect={pick}
                tip={(code) => {
                  const c = byCode(code);
                  if (!c) return [];
                  return (["online", "active_30d", "players"] as Measure[]).filter((k) => k !== measure).map((k) => ({ name: names[k], value: fmtNum(value(c, k)) }));
                }} />
              <WorldMapLegend max={max} />
            </div>
            <div className="dash-geo-side">
              <div className="dash-geo-head">
                <span>{t("Top countries")}</span>
                <span className="num">{tn(ranked.length, "{n} country", "{n} countries")}</span>
              </div>
              {top.length ? (
                <ol className="dash-geo-list">
                  {top.map((c, k) => line(c, k + 1))}
                  {extra ? line(extra, pickedAt + 1) : null}
                </ol>
              ) : (
                <Empty icon={Globe} compact title={measure === "online" ? t("Nobody online") : t("Nobody yet")}
                  text={measure === "online" ? t("Choose “Active in 30 days” to see the countries of those who played lately.") : null} />
              )}
              {unknown > 0 ? <div className="dash-geo-note">{tn(unknown, "{n} more has no country in the profile", "{n} more have no country in the profile")}</div> : null}
              <Link className="btn sm ghost dash-geo-all" href="/admin/analytics?tab=countries">
                {t("All countries")}
                <ArrowRight className="icon" aria-hidden />
              </Link>
            </div>
          </div>
        </div>
      )}
    </Card>
  );
}
