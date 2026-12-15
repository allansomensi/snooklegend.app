// The game's twelve leagues, as the home page shows them: where each starts
// (crates/proto/src/lib.rs `Tier` in the game's repository) and its colour
// (crates/client/src/league_art.rs `color`). Keep them in step with the game.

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
export type TierKey = (typeof TIER_KEYS)[number];

/** The rating everyone starts at, in the first league. */
export const INITIAL_RATING = 1200;

export type Tier = {
  key: TierKey;
  /** The rating it starts at (Rookie: where everyone starts). */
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
  { key: "rookie", min: INITIAL_RATING, color: "#bdc7db" },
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

/** A league's emblem (public/leagues: the game's own, 128 pixels across). */
export function leagueEmblem(key: TierKey): string {
  return `/leagues/${key}.webp`;
}
