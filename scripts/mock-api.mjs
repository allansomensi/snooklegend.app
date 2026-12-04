// A stand-in for the game server's public API, serving the test fixtures
// (src/lib/fixtures), to work on the site's pages without the server:
//
//     node scripts/mock-api.mjs            # on http://localhost:7878
//     NEXT_PUBLIC_API_URL=http://localhost:7878 npm run dev
//
// Players: ana (VIP) and bob; tournaments 42 (a finished knockout), 43 (an
// arena) and 44 (a knockout being played). Anything else is a 404. The
// ranking is made up: a player in every league, most of them below their
// best rating (the league stays), bob in his first ten games, and a line
// without `peak`, as a server before 0.14.4 sends them all.
import { readFileSync } from "node:fs";
import { createServer } from "node:http";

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

createServer((req, res) => {
  const url = new URL(req.url, "http://localhost");
  const body = answer(url.pathname);
  res.writeHead(body ? 200 : 404, {
    "content-type": "application/json",
    "access-control-allow-origin": "*",
    "cache-control": "public, max-age=60",
  });
  res.end(JSON.stringify(body ?? { error: "not found" }));
}).listen(port, () => console.log(`mock API on http://localhost:${port}`));
