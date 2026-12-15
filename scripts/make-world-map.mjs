// The world map of the staff portal (apps/admin/src/lib/world-map.json): every
// country's outline as an SVG path, already projected (Equal Earth, 1000
// wide, Antarctica left out), keyed by its ISO 3166-1 alpha-2 code, with
// a point inside it for the smallest ones (drawn as a dot). From Natural
// Earth's 1:50m countries (public domain), as world-atlas packs them.
//
// The tools are only needed to make the file again, not in the app: install
// them outside the project,
//
//     npm i --prefix /tmp/snook-tools world-atlas@2 topojson-client@3 topojson-simplify@3 d3-geo@3 i18n-iso-countries@7
//     TOOLS_MODULES=/tmp/snook-tools/node_modules node scripts/make-world-map.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";

const require = createRequire(process.env.TOOLS_MODULES ? process.env.TOOLS_MODULES + "/" : import.meta.url);
const { feature } = require("topojson-client");
const { presimplify, simplify, quantile } = require("topojson-simplify");
const { geoEqualEarth, geoPath, geoArea } = require("d3-geo");
const countries = require("i18n-iso-countries");

const topo = JSON.parse(readFileSync(require.resolve("world-atlas/countries-50m.json"), "utf8"));
// Fewer points: a map a few hundred pixels wide needs no more.
const simple = simplify(presimplify(topo), quantile(presimplify(topo), 0.12));
const all = feature(simple, simple.objects.countries).features;

// Shapes without a number of their own.
const BY_NAME = { Kosovo: "XK", "N. Cyprus": "CY", Somaliland: "SO", "Indian Ocean Ter.": "IO", "Ashmore and Cartier Is.": "AU", "Siachen Glacier": "IN" };
const codeOf = (f) => {
  if (f.id && countries.numericToAlpha2(f.id)) return countries.numericToAlpha2(f.id);
  return BY_NAME[f.properties.name] || null;
};

const world = { type: "FeatureCollection", features: all.filter((f) => codeOf(f) !== "AQ") };
const W = 1000;
const projection = geoEqualEarth().fitWidth(W, world);
const path = geoPath(projection);
const [[, y0], [, y1]] = path.bounds(world);
const H = Math.ceil(y1 - y0 + 2);
projection.translate([projection.translate()[0], projection.translate()[1] - y0 + 1]);
// One decimal: a tenth of a pixel at 1000 wide.
path.digits(1);

const byCode = new Map();
for (const f of world.features) {
  const code = codeOf(f);
  if (!code) continue;
  const d = path(f);
  if (!d) continue;
  const prev = byCode.get(code);
  const area = geoArea(f);
  if (prev) {
    prev.d += d;
    if (area > prev.area) Object.assign(prev, { area, c: path.centroid(f) });
  } else byCode.set(code, { d, area, c: path.centroid(f) });
}
const out = {
  width: W,
  height: H,
  source: "Natural Earth 1:50m (public domain), via world-atlas",
  countries: Object.fromEntries(
    [...byCode.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([code, v]) => {
        const [x, y] = v.c.map((n) => Math.round(n * 10) / 10);
        // [path, x, y, small]: a country under ~0.02 sr² of the globe shows as a dot too.
        return [code, [v.d, x, y, v.area < 0.00025 ? 1 : 0]];
      }),
  ),
};
const file = new URL("../apps/admin/src/lib/world-map.json", import.meta.url);
writeFileSync(file, JSON.stringify(out) + "\n");
console.log(`${byCode.size} countries, ${W}×${H}, ${(JSON.stringify(out).length / 1024).toFixed(0)} KB`);
