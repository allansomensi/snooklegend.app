// The staff portal's app icons (for phones: the home screen, the app
// switcher), from its favicon, apps/admin/static/icon.svg. Sharp is only
// needed to make them again, not in the app: install it outside the project,
//
//     npm i --prefix /tmp/snook-tools sharp
//     TOOLS_MODULES=/tmp/snook-tools/node_modules node scripts/make-admin-icons.mjs
//
// Writes apps/admin/static/admin-icons/: icon-192.png and icon-512.png (the ball on the
// portal's felt), maskable-512.png (with the safe margin
// Android's round and squircle masks need) and apple-touch-icon.png (180).
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";

const require = createRequire(process.env.TOOLS_MODULES ? process.env.TOOLS_MODULES + "/" : import.meta.url);
const sharp = require("sharp");

const svg = readFileSync(new URL("../apps/admin/static/icon.svg", import.meta.url));
const out = (f) => new URL(`../apps/admin/static/admin-icons/${f}`, import.meta.url).pathname;
// The portal's felt green: the black ball would vanish on its dark background.
const BG = "#1d6b48";

async function icon(size, ball, file) {
  const art = await sharp(svg, { density: 1200 }).resize(ball, ball).png().toBuffer();
  await sharp({ create: { width: size, height: size, channels: 4, background: BG } })
    .composite([{ input: art, gravity: "center" }])
    .png({ compressionLevel: 9 })
    .toFile(out(file));
}

await icon(192, 168, "icon-192.png");
await icon(512, 448, "icon-512.png");
// Maskable: the important part within the middle 80%.
await icon(512, 330, "maskable-512.png");
await icon(180, 150, "apple-touch-icon.png");
console.log("ok");
