import { describe, expect, it } from "vitest";
import { LEAGUE_ITEMS } from "./game-data";
import { leagueOf, parseRanking, PROVISIONAL_CAP, PROVISIONAL_GAMES, rankingPath, TIER_KEYS, tierOf, TIERS, winRate } from "./ranking";
import { LEAGUE_PRIZES } from "./rating";

describe("ranking", () => {
  it("has the game's twelve leagues: where each starts, its coins and its item", () => {
    // crates/proto/src/lib.rs: `Tier::min_rating`, `Tier::prize`; crates/proto/src/shop.rs: `league_item`.
    const game: [string, number, number, string][] = [
      ["rookie", -Infinity, 0, ""],
      ["amateur_1", 1250, 50, "frame_league_amateur"],
      ["amateur_2", 1400, 100, "cloth_league_amateur"],
      ["skilled_1", 1500, 200, "frame_league_skilled"],
      ["skilled_2", 1650, 300, "cue_league_skilled"],
      ["professional_1", 1800, 400, "frame_league_professional"],
      ["professional_2", 1950, 700, "cloth_league_professional"],
      ["master_1", 2100, 1000, "frame_league_master"],
      ["master_2", 2300, 1500, "cue_league_master"],
      ["grandmaster_1", 2500, 2000, "frame_league_grandmaster"],
      ["grandmaster_2", 2750, 3000, "cloth_league_grandmaster"],
      ["legend", 3000, 5000, "frame_league_legend"],
    ];
    expect(TIERS.map((t) => [t.key, t.min, LEAGUE_PRIZES[t.key], LEAGUE_ITEMS[t.key]?.code ?? ""])).toEqual(game);
    expect(TIERS.map((t) => t.key)).toEqual([...TIER_KEYS]);
    // The two divisions of a family share its colour.
    expect(new Set(TIERS.map((t) => t.color)).size).toBe(7);
    expect(tierOf(1500).color).toBe(tierOf(1799).color);
  });

  it("puts a rating in the league it reaches", () => {
    expect(tierOf(100).key).toBe("rookie");
    expect(tierOf(1200).key).toBe("rookie");
    expect(tierOf(1249).key).toBe("rookie");
    expect(tierOf(1250).key).toBe("amateur_1");
    expect(tierOf(1399).key).toBe("amateur_1");
    expect(tierOf(1400).key).toBe("amateur_2");
    expect(tierOf(1500).key).toBe("skilled_1");
    expect(tierOf(1650).key).toBe("skilled_2");
    expect(tierOf(1800).key).toBe("professional_1");
    expect(tierOf(1950).key).toBe("professional_2");
    expect(tierOf(2100).key).toBe("master_1");
    expect(tierOf(2300).key).toBe("master_2");
    expect(tierOf(2500).key).toBe("grandmaster_1");
    expect(tierOf(2750).key).toBe("grandmaster_2");
    expect(tierOf(2999).key).toBe("grandmaster_2");
    expect(tierOf(3000).key).toBe("legend");
    expect(tierOf(3400).key).toBe("legend");
  });

  it("keeps a league for good: it is the one of the highest rating", () => {
    // `Tier::reached` in the game.
    expect(leagueOf({ rating: 1410, peak: 1830, games: 200 }).key).toBe("professional_1");
    expect(leagueOf({ rating: 1190, peak: 1260, games: 40 }).key).toBe("amateur_1");
    // A rating above the peak told (it can't be): the rating counts.
    expect(leagueOf({ rating: 1700, peak: 1500, games: 40 }).key).toBe("skilled_2");
  });

  it("holds the league at Amateur II in the provisional games", () => {
    expect([PROVISIONAL_GAMES, PROVISIONAL_CAP]).toEqual([10, "amateur_2"]);
    expect(leagueOf({ rating: 1600, peak: 1700, games: 9 }).key).toBe("amateur_2");
    expect(leagueOf({ rating: 3100, peak: 3100, games: 0 }).key).toBe("amateur_2");
    // From the tenth game the peak counts whole, the provisional games' included.
    expect(leagueOf({ rating: 1600, peak: 1700, games: 10 }).key).toBe("skilled_2");
    // Below the cap, nothing is held back.
    expect(leagueOf({ rating: 1300, peak: 1300, games: 3 }).key).toBe("amateur_1");
    expect(leagueOf({ rating: 1180, peak: 1214, games: 9 }).key).toBe("rookie");
    expect(leagueOf({ rating: 1420, peak: 1420, games: 9 }).key).toBe("amateur_2");
  });

  it("works out a line's league without a peak, as a server before 0.14.4 sends it", () => {
    const [old, now] = parseRanking([
      { rank: 1, username: "diego", rating: 2150, games: 300, wins: 200, country: "AR" },
      { rank: 2, username: "ana", rating: 1652, peak: 1702, games: 120, wins: 70, country: "BR", vip: true },
    ]);
    // The rating stands in for the peak: 2150 was "legend" among the seven tiers, and is Master I now.
    expect(old.peak).toBeUndefined();
    expect(leagueOf(old).key).toBe("master_1");
    expect(leagueOf({ ...old, peak: 0 }).key).toBe("master_1");
    expect(leagueOf(now).key).toBe("skilled_2");
    expect(leagueOf({ ...now, rating: 1640, peak: undefined }).key).toBe("skilled_1");
  });

  it("rounds the win rate down, and is 0 without games", () => {
    expect(winRate({ wins: 2, games: 3 })).toBe(66);
    expect(winRate({ wins: 0, games: 0 })).toBe(0);
  });

  it("keeps only well-formed lines", () => {
    const ok = { rank: 1, username: "ana", rating: 1300, games: 4, wins: 3, country: "BR" };
    expect(parseRanking([ok, { rank: 2 }, null, "x"])).toEqual([ok]);
    expect(parseRanking({ error: true })).toEqual([]);
  });

  it("reads a line's games, wins and peak as numbers, whatever was sent", () => {
    const [e] = parseRanking([{ rank: 1, username: "ana", rating: 1700, peak: "1900", games: null, wins: {}, country: "BR" }]);
    expect(e).toEqual({ rank: 1, username: "ana", rating: 1700, games: 0, wins: 0, country: "BR" });
    expect(leagueOf(e).key).toBe("amateur_2");
    expect(winRate(e)).toBe(0);
    const [f] = parseRanking([{ rank: 2, username: "bob", rating: 1700, peak: 1e999, games: 40, wins: 20 }]);
    expect(f.peak).toBeUndefined();
    expect(leagueOf(f).key).toBe("skilled_2");
  });

  it("has a page in each language", () => {
    expect(rankingPath("en")).toBe("/ranking/");
    expect(rankingPath("pt")).toBe("/pt/ranking/");
    expect(rankingPath("es")).toBe("/es/ranking/");
  });
});

describe("flags", () => {
  it("lists every flag of the game's atlas, in its order", async () => {
    const { FLAG_CODES } = await import("@/admin/lib/countries");
    // crates/proto/src/countries.rs: 249 countries (16 a row in public/flags.png).
    expect(FLAG_CODES.length).toBe(249);
    expect(new Set(FLAG_CODES).size).toBe(FLAG_CODES.length);
    // Saint Helena and South Georgia (long names over several lines in the
    // game's source) were once left out, shifting every flag after them.
    expect(FLAG_CODES.indexOf("SH")).toBe(184);
    expect(FLAG_CODES.indexOf("GS")).toBe(205);
    expect(FLAG_CODES.indexOf("US")).toBe(234);
  });
});
