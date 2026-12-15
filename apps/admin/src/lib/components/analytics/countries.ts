// Where players play from: the figures of a country (the country in each
// player's profile, never one worked out from where they connect).
import { locale } from "#lib/locale.svelte.ts";
import type { CountryRow } from "#lib/types.ts";

export type Metric = "players" | "active_30d" | "active_7d" | "new_7d" | "online";
export const METRICS: Metric[] = ["players", "active_30d", "active_7d", "new_7d", "online"];

export const figure = (c: CountryRow | null | undefined, m: Metric) => (c ? Number(c[m] ?? 0) || 0 : 0);
export const codeOf = (c: CountryRow) => c.country.toUpperCase();

/** Rows added up (the whole world, or the accounts without a country). */
export function sumRows(rows: CountryRow[]): CountryRow {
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

/** The figures' names. */
export function metricNames(): Record<Metric, string> {
  const { t } = locale;
  return { players: t("Accounts"), active_30d: t("Active in 30 days"), active_7d: t("Active in 7 days"), new_7d: t("New in 7 days"), online: t("Online now") };
}
