// A stand-in for the game server's public API, serving the test fixtures
// (src/lib/fixtures), to work on the site's pages without the server:
//
//     node scripts/mock-api.mjs            # on http://localhost:7878 (this machine only)
//     NEXT_PUBLIC_API_URL=http://localhost:7878 npm run dev
//
// Players: ana (VIP) and bob; tournaments 42 (a finished knockout), 43 (an
// arena) and 44 (a knockout being played). Anything else is a 404. The
// ranking is made up: a player in every league, most of them below their
// best rating (the league stays), bob in his first ten games, and a line
// without `peak`, as a server before 0.14.4 sends them all.
//
// And two of the staff API's answers, to whoever asks (no sign-in here), to
// work on the portal's list of the most active players (Analytics → Most
// active): GET /admin/api/me and GET /admin/api/analytics/active. The
// players are made up. To open the portal with them, give the tab any
// session in the browser's console and load /admin/analytics?tab=active:
//
//     sessionStorage.setItem("snook-legend-admin", "mock")
import { readFileSync } from "node:fs";
import { createServer } from "node:http";

// For developing only: it answers the staff API to anyone, so never where the site is served.
if (process.env.VERCEL || process.env.NODE_ENV === "production") {
  console.error("mock API: not started (a production environment)");
  process.exit(1);
}

const dir = new URL("../src/lib/fixtures/", import.meta.url);
const read = (f) => JSON.parse(readFileSync(new URL(f, dir), "utf8"));
const port = Number(process.env.PORT || 7878);

function answer(path) {
  let m;
  if ((m = path.match(/^\/api\/players\/([^/]+)$/))) {
    const name = decodeURIComponent(m[1]).toLowerCase();
    return ["ana", "bob"].includes(name) ? read(`player-${name}.json`) : null;
  }
  if (path === "/api/tournaments") return read("tournaments.json");
  if ((m = path.match(/^\/api\/tournaments\/(\d+)$/))) {
    return ["42", "43", "44"].includes(m[1]) ? read(`tournament-${m[1]}.json`) : null;
  }
  if (path === "/api/supporters") return read("supporters.json");
  if (path === "/api/leaderboard") {
    const ana = read("player-ana.json").ratings[0];
    const bob = read("player-bob.json").ratings[0];
    // [name, rating, peak, games, wins, country, more]
    const lines = [
      ["diego", 3012, 3048, 1480, 1012, "AR"],
      ["fumiko", 2764, 2790, 1105, 731, "JP"],
      ["hans", 2488, 2531, 960, 602, "DE", { vip: true }],
      ["carla", 2305, 2342, 820, 498, "ES"],
      ["gustavo", 2096, 2140, 705, 411, "BR"],
      ["emma", 1962, 1962, 540, 309, "US"],
      ["ines", 1790, 1836, 410, 228, "PT"],
      ["ana", ana.rating, ana.peak, ana.games, ana.wins, "BR", { vip: true }],
      ["otto", 1540, null, 230, 121, "AT"],
      ["lola", 1431, 1455, 96, 52, "MX"],
      ["tito", 1388, 1402, 64, 33, "CL"],
      ["nina", 1262, 1271, 31, 17, "UY"],
      ["bob", bob.rating, bob.peak, bob.games, bob.wins, "PT", { admin: true }],
    ];
    return lines.map(([username, rating, peak, games, wins, country, more], k) => ({
      rank: k + 1, username, rating, games, wins, ...(peak ? { peak } : {}), country, ...more,
    }));
  }
  return null;
}

/** How long the game server keeps who was online in which hour, in days. */
const HOURS_DAYS = 7;

/**
 * The staff's list of the most active players of the last `days` days, as
 * the game server (0.14.4) answers it: made-up accounts, the most games
 * first, `limit` of them; their hours online only over a period the server
 * keeps them for.
 */
function mostActive(days, limit) {
  const now = Math.floor(Date.now() / 1000);
  const names = [
    "fumiko", "diego", "hans", "carla", "gustavo", "emma", "ines", "ana", "otto", "lola", "tito", "nina", "bob", "wei", "sofia", "mateus",
    "priya", "lucas", "olga", "kenji", "rafa", "zoe", "ivan", "dora", "paulo", "mia", "noor", "leo", "yara", "theo", "lia", "omar",
    "bruna", "hugo", "aiko", "caio", "elif", "joao", "kira", "nuno", "rosa", "sven", "tais", "ugo", "vera", "will", "xica", "yuri",
    "alba", "beto", "cleo", "davi", "enzo", "flor", "gael", "hana", "igor", "jade", "kaue", "lara", "milo", "nara", "oto", "pia",
  ];
  const countries = ["JP", "AR", "DE", "ES", "BR", "US", "PT", "BR", "AT", "MX", "CL", "UY", "PT", "CN", "BR", "BR", "IN", "BR", ""];
  const sets = [["windows"], ["android"], ["windows", "android"], ["linux"], ["windows"], ["macos"], ["android"], ["windows", "linux", "android"], []];
  const players = names.map((username, k) => {
    // The busiest play some thirteen games a day; the last only sign in.
    const games = Math.max(0, Math.round((days * 13) / (1 + k * 0.45)) - (k > 48 ? 3 : 0));
    const days_active = Math.min(days, Math.max(1, Math.ceil(games / 14), Math.round(days * (0.25 + ((k * 7) % 10) / 13))));
    return {
      username,
      country: countries[k % countries.length],
      role: username === "bob" ? "admin" : username === "ines" ? "moderator" : "player",
      online: k % 9 === 1,
      games,
      rated_games: Math.round(games * (0.35 + ((k * 3) % 7) / 12)),
      wins: Math.round(games * (0.3 + ((k * 5) % 9) / 20)),
      days_active,
      ...(days <= HOURS_DAYS ? { hours_online: Math.min(days_active * 9, Math.round(games * 0.4) + days_active + (k % 4)) } : {}),
      last_game_at: games ? now - 600 - k * 5400 - (k % 5) * 977 : null,
      last_seen: now - 300 - k * 4000,
      platforms: sets[k % sets.length],
    };
  });
  players.sort((a, b) => b.games - a.games || b.days_active - a.days_active);
  const first = Math.floor(now / 86400) - (days - 1);
  return { days, since: first * 86400, hours_days: HOURS_DAYS, total: 148 + days * 3, players: players.slice(0, limit) };
}

/** The staff API's answers this stand-in has (see the top of the file). */
function staffAnswer(path, query) {
  if (path === "/admin/api/me") return { username: "staff", role: "admin", avatar: "" };
  if (path === "/admin/api/analytics/active") {
    const whole = (v, fallback, most) => Math.min(most, Math.max(1, Math.floor(Number(v)) || fallback));
    return mostActive(whole(query.get("days"), 7, 90), whole(query.get("limit"), 50, 200));
  }
  return null;
}

/** A request's answer (throws on an address that can't be read). */
function respond(req, res) {
  const url = new URL(req.url, "http://localhost");
  const staff = url.pathname.startsWith("/admin/api/");
  const cors = {
    "access-control-allow-origin": "*",
    // The portal sends its session in a header, so the browser asks first.
    ...(staff ? { "access-control-allow-headers": "authorization, content-type", "access-control-allow-methods": "GET, POST, DELETE" } : {}),
  };
  if (req.method === "OPTIONS") {
    res.writeHead(204, cors);
    res.end();
    return;
  }
  const body = staff ? staffAnswer(url.pathname, url.searchParams) : answer(url.pathname);
  res.writeHead(body ? 200 : 404, {
    "content-type": "application/json",
    ...cors,
    "cache-control": staff ? "no-store" : "public, max-age=60",
  });
  res.end(JSON.stringify(body ?? { error: "not found" }));
}

createServer((req, res) => {
  try {
    respond(req, res);
  } catch {
    // A malformed address (`/api/players/%zz`, `//`).
    res.writeHead(400, { "content-type": "application/json", "access-control-allow-origin": "*" });
    res.end(JSON.stringify({ error: "bad request" }));
  }
}).listen(port, "127.0.0.1", () => console.log(`mock API on http://localhost:${port}`));
