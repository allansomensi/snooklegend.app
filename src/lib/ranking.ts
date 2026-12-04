// The world ranking, as the game server publishes it (`GET /api/leaderboard`,
// public, the top 100 under each set of rules), and the game's leagues
// (crates/proto/src/lib.rs `Tier`; their colours, crates/client/src/league_art.rs
// `color`): keep both in step with the game.

import { apiBase } from "@/admin/lib/config";
import { LOCALE_INFO, type Locale } from "@/i18n";
import { num, numOrNull } from "./api";
import { ELO } from "./rating";

export const RULES = ["brazilian", "official"] as const;
export type Rules = (typeof RULES)[number];

/** One line of the ranking (`LeaderboardEntry` in the game's protocol). */
export type RankingEntry = {
  rank: number;
  username: string;
  rating: number;
  games: number;
  wins: number;
  /** The highest rating they had under these rules (a server before 0.14.4 doesn't send it). */
  peak?: number;
  country?: string;
  vip?: boolean;
  admin?: boolean;
};

export const TIER_KEYS = [
  "rookie",
  "amateur_1",
  "amateur_2",
  "skilled_1",
  "skilled_2",
  "professional_1",
  "professional_2",
  "master_1",
  "master_2",
  "grandmaster_1",
  "grandmaster_2",
  "legend",
] as const;
/** A league, as the public API writes it (`Tier::code`). */
export type TierKey = (typeof TIER_KEYS)[number];

export type Tier = {
  key: TierKey;
  /** The rating it starts at (everyone starts at 1200, in the first one). */
  min: number;
  /** Its colour in the game: a family's two divisions share one. */
  color: string;
};

const AMATEUR = "#dbb091";
const SKILLED = "#6be694";
const PROFESSIONAL = "#70b8ff";
const MASTER = "#cc99ff";
const GRANDMASTER = "#ff9c33";

/** The leagues, lowest first. */
export const TIERS: readonly Tier[] = [
  { key: "rookie", min: -Infinity, color: "#bdc7db" },
  { key: "amateur_1", min: 1250, color: AMATEUR },
  { key: "amateur_2", min: 1400, color: AMATEUR },
  { key: "skilled_1", min: 1500, color: SKILLED },
  { key: "skilled_2", min: 1650, color: SKILLED },
  { key: "professional_1", min: 1800, color: PROFESSIONAL },
  { key: "professional_2", min: 1950, color: PROFESSIONAL },
  { key: "master_1", min: 2100, color: MASTER },
  { key: "master_2", min: 2300, color: MASTER },
  { key: "grandmaster_1", min: 2500, color: GRANDMASTER },
  { key: "grandmaster_2", min: 2750, color: GRANDMASTER },
  { key: "legend", min: 3000, color: "#ffd652" },
];

/**
 * The rated games under a set of rules that are provisional (the Elo's own),
 * and the highest league a player can be in until they have played them: a
 * few lucky games don't make a league (`Tier::PROVISIONAL_GAMES`,
 * `Tier::PROVISIONAL_CAP`).
 */
export const PROVISIONAL_GAMES = ELO.provisionalGames;
export const PROVISIONAL_CAP: TierKey = "amateur_2";

/** The league a rating reaches, whatever the games played (`Tier::of`). */
export function tierOf(rating: number): Tier {
  let tier = TIERS[0];
  for (const t of TIERS) if (rating >= t.min) tier = t;
  return tier;
}

export function tierByKey(key: TierKey): Tier {
  return TIERS[TIER_KEYS.indexOf(key)];
}

/**
 * A player's league under one set of rules (`Tier::reached`): the one of
 * the highest rating they ever had there, so it never goes down; no higher
 * than Amateur II until they have ten rated games there. Without a `peak`
 * (a server before 0.14.4), the rating stands in for it.
 */
export function leagueOf(p: { rating: number; peak?: number; games: number }): Tier {
  const league = tierOf(Math.max(p.peak || 0, p.rating));
  const cap = tierByKey(PROVISIONAL_CAP);
  return p.games < PROVISIONAL_GAMES && league.min > cap.min ? cap : league;
}

/** A league's emblem (public/leagues: the game's own, 128 pixels across). */
export function leagueEmblem(key: TierKey): string {
  return `/leagues/${key}.webp`;
}

/** Administrators' names are red in the game (and no one else's is). */
export const ADMIN_RED = "#ff5245";

/** The ranking's page in each language: `/ranking/`, `/pt/ranking/`, `/es/ranking/`. */
export function rankingPath(locale: Locale): string {
  return `${LOCALE_INFO[locale].path}ranking/`;
}

/** The ranking under `rules`, on the game server (the staff portal's API host). */
export function leaderboardUrl(rules: Rules): string {
  return `${apiBase()}/api/leaderboard?rules=${rules}`;
}

/** Wins over games, rounded down (as the game shows it); 0 without games. */
export function winRate(e: Pick<RankingEntry, "wins" | "games">): number {
  return e.games > 0 ? Math.floor((e.wins * 100) / e.games) : 0;
}

/**
 * Reads the server's answer, keeping only well-formed lines. Their games,
 * wins and peak are numbers or left out (0, 0, none): anything else would
 * make a league or a win rate of NaN.
 */
export function parseRanking(data: unknown): RankingEntry[] {
  if (!Array.isArray(data)) return [];
  return data
    .filter(
      (e): e is RankingEntry =>
        typeof e === "object" &&
        e !== null &&
        typeof (e as RankingEntry).username === "string" &&
        typeof (e as RankingEntry).rating === "number" &&
        typeof (e as RankingEntry).rank === "number",
    )
    .map(({ peak, ...e }) => {
      const best = numOrNull(peak);
      return { ...e, games: num(e.games), wins: num(e.wins), ...(best === null ? {} : { peak: best }) };
    });
}
