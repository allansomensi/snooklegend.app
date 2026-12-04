import { describe, expect, it } from "vitest";
import ana from "./fixtures/player-ana.json";
import bob from "./fixtures/player-bob.json";
import supporters from "./fixtures/supporters.json";
import t42 from "./fixtures/tournament-42.json";
import t43 from "./fixtures/tournament-43.json";
import t44 from "./fixtures/tournament-44.json";
import tournaments from "./fixtures/tournaments.json";
import { CUES, FRAMES } from "./game-data";
import { achievementText, avatarSrc, cueName, frameOf, mainRating, parsePlayer, plausibleName, retiredAchievement, winRateOf } from "./player";
import { playerPath, tournamentPath, pagePath, languagesOf } from "./routes";
import { parseSupporters } from "./supporters";
import { fullBracket, parseTournament, parseTournaments, reached, roundCount, roundKind } from "./tournaments";

// The examples of the public API's contract, as written.
const CONTRACT_PLAYER = {
  username: "ana", country: "BR", avatar: "a12", vip: true, supporter: true,
  role: "player", created_at: 1700000000, last_seen_days: 2, level: 23,
  frame: "frame_gold", cue: "cue_dragon", cue_rarity: "legendary",
  ratings: [
    { rules: "brazilian", rating: 1650, peak: 1702, tier: "gold", games: 120, wins: 70, rank: 12 },
    { rules: "official", rating: 1500, peak: 1500, tier: "silver", games: 0, wins: 0, rank: null },
  ],
  achievements: [{ code: "golden_break", name: "Golden break", description: "…", unlocked_at: 1700000000, medal: "ruby", secret: false }],
  trophies: [{ kind: "tournament", name: "Saturday Cup", players: 16, at: 1700000000, tournament_id: 42 }],
  recent: [{ id: 9001, at: 1700000000, rules: "official", rated: true, opponent: "bob", opponent_country: "PT", won: true, delta: 12, reason: "eight_ball" }],
  career: { games: 140, wins: 80, break_and_runs: 3, best_streak: 7 },
};

describe("players", () => {
  it("reads the contract's example", () => {
    const p = parsePlayer(CONTRACT_PLAYER)!;
    expect(p.username).toBe("ana");
    expect(p.vip && p.supporter).toBe(true);
    expect(p.ratings.map((r) => r.rules)).toEqual(["brazilian", "official"]);
    // "gold" and "silver" aren't leagues of the game: the league is worked out
    // from the best rating (and without rated games it stops at Amateur II).
    expect(p.ratings[0]).toMatchObject({ rating: 1650, peak: 1702, tier: "skilled_2", provisional: false, rank: 12 });
    expect(p.ratings[1]).toMatchObject({ tier: "amateur_2", provisional: true, rank: null, games: 0 });
    expect(p.achievements[0]).toMatchObject({ code: "golden_break", medal: "ruby", unlockedAt: 1700000000 });
    expect(p.trophies[0]).toEqual({ kind: "tournament", name: "Saturday Cup", players: 16, at: 1700000000, tournamentId: 42 });
    expect(p.recent[0]).toMatchObject({ opponent: "bob", opponentCountry: "PT", won: true, delta: 12, rated: true });
    expect(p.career).toEqual({ games: 140, wins: 80, breakAndRuns: 3, bestStreak: 7 });
    expect(p.cueRarity).toBe("legendary");
  });

  it("takes the league of a server that knows the twelve", () => {
    const rating = (r: object) => parsePlayer({ username: "ana", ratings: [{ rules: "brazilian", ...r }] })!.ratings[0];
    // 0.14.4: one of the twelve codes, by the best rating, and `provisional`.
    expect(rating({ rating: 1652, peak: 1702, tier: "skilled_2", games: 120, wins: 70, provisional: false })).toMatchObject({ tier: "skilled_2", provisional: false });
    expect(rating({ rating: 2990, peak: 3004, tier: "legend", games: 900, wins: 600, provisional: false }).tier).toBe("legend");
    expect(rating({ rating: 1188, peak: 1214, tier: "rookie", games: 9, wins: 3, provisional: true })).toMatchObject({ tier: "rookie", provisional: true });
    // A league it doesn't know (a later server's): the one of the best rating.
    expect(rating({ rating: 3300, peak: 3300, tier: "immortal", games: 900, wins: 800, provisional: false }).tier).toBe("legend");
  });

  it("works out the league for a server before 0.14.4", () => {
    const rating = (r: object) => parsePlayer({ username: "ana", ratings: [{ rules: "brazilian", ...r }] })!.ratings[0];
    // It names one of its seven tiers, by the rating of the day, and says no `provisional`.
    // Its "legend" started at 2100, where Master I starts now.
    expect(rating({ rating: 2150, peak: 2180, tier: "legend", games: 300, wins: 200 })).toMatchObject({ tier: "master_1", provisional: false });
    // Its "rookie" was below 1250 today: the best rating says Amateur II, kept for good.
    expect(rating({ rating: 1210, peak: 1420, tier: "rookie", games: 40, wins: 18 }).tier).toBe("amateur_2");
    // Names that are gone ("expert"), and one that stayed with another meaning ("master": from 1700).
    expect(rating({ rating: 1652, peak: 1702, tier: "expert", games: 120, wins: 70 }).tier).toBe("skilled_2");
    expect(rating({ rating: 1840, peak: 1840, tier: "master", games: 80, wins: 50 }).tier).toBe("professional_1");
    // The first ten rated games: held at Amateur II, as in the game.
    expect(rating({ rating: 1530, peak: 1530, tier: "expert", games: 9, wins: 9 })).toMatchObject({ tier: "amateur_2", provisional: true });
    // No peak either: the rating stands in for it.
    expect(rating({ rating: 1990, tier: "grandmaster", games: 60, wins: 40 })).toMatchObject({ tier: "professional_2", peak: 1990 });
  });

  it("reads the fixtures, the rarest medals first", () => {
    const p = parsePlayer(ana)!;
    expect(p.ratings.map((r) => [r.tier, r.provisional])).toEqual([["skilled_2", false], ["amateur_2", true]]);
    expect(p.achievements[0].medal).toBe("ruby");
    expect(p.achievements.at(-1)!.medal).toBe(null);
    expect(mainRating(p).rules).toBe("brazilian");
    const b = parsePlayer(bob)!;
    // A player with games under one set of rules only still has both.
    expect(b.ratings.map((r) => [r.rules, r.games])).toEqual([["brazilian", 0], ["official", 9]]);
    expect(b.role).toBe("moderator");
    expect(mainRating(b).rules).toBe("official");
    expect(mainRating(b)).toMatchObject({ tier: "rookie", provisional: true });
  });

  it("refuses what isn't a player, and survives missing fields", () => {
    expect(parsePlayer(null)).toBe(null);
    expect(parsePlayer({ error: "not found" })).toBe(null);
    expect(parsePlayer([])).toBe(null);
    const p = parsePlayer({ username: "zé" })!;
    expect(p).toMatchObject({ level: 1, vip: false, country: "", achievements: [], recent: [], career: null, cueRarity: null });
    expect(p.ratings).toHaveLength(2);
  });

  it("names pictures, cues and achievements", () => {
    expect(avatarSrc("pic_crown")).toBe("/avatars/pic_crown.webp");
    expect(avatarSrc("ana")).toBe("/avatars/pic_thirteen.webp");
    expect(avatarSrc("a12")).toBe(null);
    expect(avatarSrc("")).toBe(null);
    expect(cueName("cue_dragon", "en")).toBe("Dragon scale");
    expect(cueName("cue_dragon", "pt")).toBe("Escama de dragão");
    expect(cueName("cue_winter_2026", "en")).toBe("Winter 2026");
    expect(frameOf("frame_gold")?.shine).toBe(true);
    expect(frameOf("frame_none")).toBe(null);
    expect(achievementText({ code: "golden_break", name: "x", description: "y" }, "es").name).toBe("Saque de oro");
    expect(achievementText({ code: "new_one", name: "New", description: "Desc" }, "pt")).toEqual({ name: "New", description: "Desc" });
    // A league's achievement is named after the league, in the site's words.
    const league = { code: "league_grandmaster_2", name: "Grandmaster II", description: "Reach the Grandmaster II league." };
    expect(achievementText(league, "en")).toEqual({ name: league.name, description: league.description });
    expect(achievementText(league, "pt")).toEqual({ name: "Grão-Mestre II", description: "Chegue à liga Grão-Mestre II." });
    expect(achievementText(league, "es")).toEqual({ name: "Gran maestro II", description: "Llega a la liga Gran maestro II." });
    expect(achievementText({ code: "league_of_its_own", name: "New", description: "Desc" }, "pt").name).toBe("New");
    // What the tiers before the leagues brought is still named, and marked as no longer won.
    expect(achievementText({ code: "rating_1500", name: "Expert", description: "…" }, "pt").name).toBe("Experiente");
    expect(["rating_1300", "rating_1500", "rating_1700", "rating_1900", "rating_2100"].every(retiredAchievement)).toBe(true);
    expect(["league_skilled_1", "wins_100", "new_one"].some(retiredAchievement)).toBe(false);
    expect([CUES.cue_legend.retired, FRAMES.frame_legend.retired]).toEqual([true, true]);
    expect([CUES.cue_league_master.retired, FRAMES.frame_league_legend.retired]).toEqual([undefined, undefined]);
    expect(cueName("cue_league_skilled", "en")).toBe("Skilled league cue");
    expect(frameOf("frame_league_legend")?.shine).toBe(true);
    expect(winRateOf(70, 120)).toBe(58);
    expect(winRateOf(0, 0)).toBe(0);
  });

  it("has an address in each language", () => {
    expect(playerPath("en", "ana")).toBe("/player/ana/");
    expect(playerPath("pt", "ana")).toBe("/jogador/ana/");
    expect(playerPath("es", "Ana_1")).toBe("/es/jugador/Ana_1/");
    expect(playerPath("en", "a b")).toBe("/player/a%20b/");
    expect(plausibleName("ana")).toBe(true);
    expect(plausibleName("a/b")).toBe(false);
    expect(plausibleName("x".repeat(40))).toBe(false);
    // Portuguese answers for pt-BR and for Portuguese anywhere else.
    expect(languagesOf((l) => playerPath(l, "ana"))).toEqual({
      "x-default": "/player/ana/",
      en: "/player/ana/",
      "pt-BR": "/jogador/ana/",
      pt: "/jogador/ana/",
      es: "/es/jugador/ana/",
    });
    expect(languagesOf((l) => playerPath(l, "ana"), true)["x-default"]).toBe("https://snooklegend.app/player/ana/");
  });
});

describe("tournaments", () => {
  it("reads the contract's examples", () => {
    const list = parseTournaments([
      { id: 42, name: "Saturday Cup", rules: "official", format: "knockout", size: 16, players: 14, state: "finished",
        starts_at: 1700000000, ends_at: 1700003600, champion: "ana", runner_up: "bob", prize_pool: 3400, entry_fee: 100, rated: true },
    ])!;
    expect(list[0]).toMatchObject({ id: 42, players: 14, champion: "ana", runnerUp: "bob", prizePool: 3400, entryFee: 100, startsAt: 1700000000 });
    const t = parseTournament({
      id: 42, name: "…", rules: "official", format: "knockout", size: 16, state: "finished",
      starts_at: 0, ends_at: 0, rated: true, entry_fee: 100, prize_pool: 3400, prizes: [2380, 1020],
      item_prize: "cue_winter_2026", champion: "ana", runner_up: "bob",
      players: [{ username: "ana", country: "BR", seed: 1 }],
      rounds: [[{ a: "ana", b: "bob", winner: "ana", match_id: 9001, score: "" }]],
      standings: [{ username: "ana", points: 12, games: 5, streak: 3 }],
    })!;
    expect(t).toMatchObject({ startsAt: null, endsAt: null, prizes: [2380, 1020], itemPrize: "cue_winter_2026", players: 1 });
    expect(t.rounds[0][0]).toEqual({ a: "ana", b: "bob", winner: "ana", matchId: 9001, score: "" });
    expect(t.standings[0]).toEqual({ username: "ana", points: 12, games: 5, streak: 3 });
    expect(parseTournaments({})).toBe(null);
    expect(parseTournament({ name: "no id" })).toBe(null);
  });

  it("reads the fixtures", () => {
    expect(parseTournaments(tournaments)!.length).toBe(5);
    const k = parseTournament(t42)!;
    expect(k.rounds.map((r) => r.length)).toEqual([8, 4, 2, 1]);
    expect(k.runnerUp).not.toBe(k.champion);
    const a = parseTournament(t43)!;
    expect(a.format).toBe("arena");
    expect(a.standings[0].username).toBe("diego");
  });

  it("draws the whole bracket, played or not", () => {
    const t = parseTournament(t44)!;
    const b = fullBracket(t.rounds, t.size);
    expect(b.map((r) => r.length)).toEqual([4, 2, 1]);
    expect(b[1][0].a).toBe("ana");
    expect(b[1][1]).toEqual({ a: null, b: null, winner: null, matchId: null, score: "" });
    expect(fullBracket([], 4).map((r) => r.length)).toEqual([2, 1]);
    expect(roundCount(16)).toBe(4);
    expect(roundCount(8)).toBe(3);
    expect(roundKind(3, 4)).toEqual({ kind: "final", of: 2 });
    expect(roundKind(2, 4).kind).toBe("semi");
    expect(roundKind(1, 4).kind).toBe("quarter");
    expect(roundKind(0, 4)).toEqual({ kind: "round", of: 16 });
  });

  it("knows how far each player went", () => {
    const k = parseTournament(t42)!;
    const r = reached(k.rounds);
    expect(r.get(k.champion!)).toBe(4);
    expect(r.get(k.runnerUp!)).toBe(3);
  });

  it("has an address in each language", () => {
    expect(tournamentPath("en", 42)).toBe("/tournaments/42/");
    expect(tournamentPath("pt", 42)).toBe("/pt/torneios/42/");
    expect(tournamentPath("es", 42)).toBe("/es/torneos/42/");
    expect(pagePath("pt", "supporters")).toBe("/pt/apoiadores/");
    expect(pagePath("es", "rules")).toBe("/es/reglas/");
  });
});

describe("supporters", () => {
  it("reads them, the longest-standing first", () => {
    const s = parseSupporters(supporters)!;
    expect(s[0]).toMatchObject({ username: "carla", months: 12, vip: false });
    expect(parseSupporters([{ username: "" }, { nope: 1 }, { username: "x", country: "br" }])).toEqual([
      { username: "x", country: "BR", since: 0, months: 0, vip: false },
    ]);
    expect(parseSupporters(null)).toBe(null);
  });
});
