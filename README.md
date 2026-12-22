<p align="center"><img src="apps/site/public/brand/icon-128.png" width="96" alt="Snook Legend"></p>

# snooklegend.app

The website of [Snook Legend](https://github.com/allansomensi/snook-legend), a 3D
eight-ball pool game for Windows, macOS and Linux, and the game's staff portal.
Two apps in one pnpm workspace, each built to static files and served by a
Cloudflare Worker that runs no code of its own:

| App | Address | What | Stack |
|---|---|---|---|
| [`apps/site`](apps/site) | [snooklegend.app](https://snooklegend.app) | shows the game and gets it installed in a minute | Astro 7 (every page plain HTML made at build time), Svelte 5 islands, Tailwind CSS 4 |
| [`apps/admin`](apps/admin) | [admin.snooklegend.app](https://admin.snooklegend.app) | moderation, the lounge, events, the economy, metrics and the server, for the game's staff | SvelteKit 3 as a single-page app, Svelte 5, TanStack Query, bits-ui |

Serving files from a Worker costs nothing and counts against no limit, so
neither app spends the Cloudflare plan, and neither asks the game server for
anything a visitor didn't ask for: the website calls it only from its two
account pages, when a player uses them; the portal, only for the staff.

## The website

- **One button that downloads the right thing.** The page recognises the visitor's
  computer: on Windows the big button downloads the `.msi`; on a Mac or Linux it
  opens the one-line installer (with a copy button) and the files for each processor.
  After the click, a window walks through the installation, including what to do
  when Windows SmartScreen or macOS Gatekeeper complains about an unsigned program.
  On a phone, it offers to send the link.
- **Every way to install**, per system: the installer, the Microsoft Store, the
  portable `.zip`, PowerShell, the shell installer and the `.tar.xz` archives, with
  sizes, the SHA-256 checksums and the command that verifies them.
- **Always the latest version.** Downloads point at `releases/latest/download/…`, so
  they never go stale. The version number, sizes and checksums are read from the
  GitHub release while building, so the site is built again after each release
  ([Deploying](#deploying)).
- **In English, Portuguese and Spanish** (`/`, `/pt/`, `/es/`), with the game's own
  screenshots in each language. A first visit from a Portuguese or Spanish browser
  goes to its language; the choice in the menu is remembered (in the browser only:
  the site sets no cookie).
- **Visits counted without cookies:** Cloudflare Web Analytics (pages, where visitors
  came from, countries, browsers, load times; no cookies, nobody told apart), in the
  published site only. Its token is `WEB_ANALYTICS_TOKEN` in `apps/site/src/lib/site.ts`;
  the numbers are in Cloudflare → Analytics & Logs → Web Analytics. The portal is
  not measured.
- Features, both sets of rules, the leagues, the fifteen opponents, a screenshot
  gallery, system requirements and an FAQ; a download page of its own; an
  illustrated rules guide; the privacy policy and the terms of use.
- **Light:** about 37 KB of JavaScript (gzipped) on the home page, most of it
  Svelte's runtime for the download button and its window, plus Cloudflare's
  analytics script; everything else is HTML and CSS.

| Page | English | Português | Español |
|---|---|---|---|
| The game | `/` | `/pt/` | `/es/` |
| Download | `/download/` | `/pt/baixar/` | `/es/descargar/` |
| The rules guide, illustrated | `/rules/` | `/pt/regras/` | `/es/reglas/` |
| Privacy policy | `/privacy/` | `/pt/privacidade/` | `/es/privacidad/` |
| Terms of use | `/terms/` | `/pt/termos/` | `/es/terminos/` |
| A forgotten password (ask for the link; with `#token=…`, choose the new one) | `/reset-password/` | `/pt/redefinir-senha/` | `/es/restablecer-contrasena/` |
| The recovery e-mail confirmed (with `#token=…`) | `/confirm-email/` | `/pt/confirmar-email/` | `/es/confirmar-correo/` |

The addresses are in `apps/site/src/lib/routes.ts`. The players' profiles, the
ranking, the tournaments, the supporters, the rating calculator and the page of
the test on Android are gone: their old addresses lead to the home page of their
language for good (301, `apps/site/public/_redirects`).

**The account pages** are opened from the game ("Forgot your password?") and
from the server's e-mails, whose links carry the token after `#` (never sent to
a server; the page takes it out of the address). The game server has their
addresses too (`crates/server/src/mail.rs`): change them together. They call the
server's account API (`/api/account/…`) from the browser
(`apps/site/src/lib/account.ts`), which answers only this site's origin, and say
`noindex`.

**The legal pages:** the game and its server link to their addresses (the
server's old `/privacidade`, `/terms`… redirect here): change them only with
redirects. The texts are in `apps/site/src/content/legal/` (Portuguese is the
reference text). Who provides the game is filled in while building, from
secrets of the build ([Deploying](#deploying)), so no personal data is kept in
this repository:

| Variable | What |
|---|---|
| `LEGAL_CONTROLLER` | the person or company who provides the game and controls the data |
| `LEGAL_DOCUMENT` | their CPF or CNPJ (left out when empty) |
| `LEGAL_ADDRESS` | their address (left out when empty) |
| `LEGAL_CONTACT` | the e-mail (or web address) for support, refunds, appeals and privacy requests |

Brazilian law on online sales (Decreto 7.962/2013) asks a seller to show their
name, CPF or CNPJ, address and an electronic contact: set them all while the game
sells anything. A change to them takes a new build.

When a page's text changes, change its date with it: `LEGAL_UPDATED`
(`apps/site/src/lib/legal.ts`) and `RULES_UPDATED` (`apps/site/src/lib/rules-guide.ts`).

### Search engines

- **Each page's own title and description** (`apps/site/src/lib/metadata.ts`, the
  words in `apps/site/src/i18n/`), its canonical address and its versions in the
  other languages (`hreflang` `en`, `pt-BR` and `pt`, `es`, and `x-default` =
  English), `<html lang>` per language, and cards for social networks (Open Graph, X).
- **Structured data** (JSON-LD, `apps/site/src/lib/structured-data.ts`): the
  organization with its official profiles, the site, the game (`VideoGame`: free,
  its systems, screenshots, version, downloads, the Microsoft Store), breadcrumbs,
  the questions where a page shows them, `Article` for the rules guide. Only
  what's true: no ratings or reviews.
- **`/sitemap.xml`** (every page in every language with its alternates and the
  home pages' screenshots) and **`/robots.txt`**, both made at build time.

Telling Google and Bing the site is yours: set `GOOGLE_SITE_VERIFICATION`
(Search Console → Add property → URL prefix → HTML tag: the `content` value)
and/or `BING_SITE_VERIFICATION` (Bing Webmaster Tools, `msvalidate.01`) as build
variables, build again, verify, then submit `https://snooklegend.app/sitemap.xml`
in both.

Telling Flathub the game's Flatpak (`app.snooklegend.SnookLegend`) is published by
the owner of snooklegend.app: Flathub reads `/.well-known/org.flathub.VerifiedApps.txt`
(`apps/site/public/.well-known/`) and looks for the app's token in it. The token is
shown on flathub.org (Developer Portal → the app → Verification → Website) once the
submission is accepted: add it on a line of its own, deploy, then press "Verify" there.

### Security

Each page's Content Security Policy is in its `<head>`, written by Astro with the
hash of every inline script and style the page has (Astro's own island loader, the
script that takes a first visit to its language before the page is drawn, the rules
guide's scenes): nothing else inline runs, and the only servers the browser talks
to besides the site are the game server (the account pages) and Cloudflare Web
Analytics. `apps/site/public/_headers` adds what a
`<meta>` can't say (no frames, HSTS, no sniffing…) and keeps the build's files,
named by their content, a year.

**`/.well-known/security.txt`** (RFC 9116, `apps/site/src/lib/security-txt.ts`) says
where to report a vulnerability in the game, its server, the site or the portal:
GitHub's private reports on the game's repository (its Settings → Security →
Private vulnerability reporting must be on) and `LEGAL_CONTACT` before it when that
is an e-mail or web address. Its `Expires` is 300 days after the build, so each
build moves it on.

## The staff portal

[admin.snooklegend.app](https://admin.snooklegend.app/) is for the game's moderators
and administrators (what each page and action does, and the roles: the game's
[`docs/ADMIN.md`](https://github.com/allansomensi/snook-legend/blob/main/docs/ADMIN.md);
its API: [`docs/ADMIN-API.md`](https://github.com/allansomensi/snook-legend/blob/main/docs/ADMIN-API.md)).
It is a single-page app: one `index.html`, the same for everyone, and the build's
files; every address (`/players/ana/moderation`, `/reports?status=open`…) is that
page, which draws the right screen in the browser (`not_found_handling:
"single-page-application"` in `apps/admin/wrangler.jsonc`). Everything it shows
comes from the game server's staff API (`/admin/api`, Rust, on Render), asked for
from the browser. Its old addresses on the website (`snooklegend.app/admin/…`)
lead to the same page here (301, `apps/site/public/_redirects`).

- **Signing in:** with a game account (moderator or administrator), in two steps:
  the password, then a code from an authenticator app (two-step verification is
  required; the first sign-in sets it up with a QR code drawn here,
  `apps/admin/src/lib/qr.ts`, and shows ten recovery codes). The session is a
  bearer token kept for the tab only (`sessionStorage`, never a cookie, so there
  is no CSRF surface); it lasts 8 hours. "Keep me signed in on this device"
  (ticked by default in the installed app) also keeps a device token in
  `localStorage`, traded for a new session whenever the tab's is missing or ends
  (`resumeWithDevice`, `apps/admin/src/lib/api.ts`), until the device goes 30 days
  unused. *Your account* (`/account`) lists the devices, signs them out and makes
  new recovery codes. Without a session, every page sends to `/login`, and back
  to the same page after signing in.
- **The API:** `apps/admin/src/lib/api.ts` calls `PUBLIC_API_URL` + `/admin/api`
  with the token; errors carry the server's own words, translated. The server
  answers browsers only from the portal's origin (`SNOOK_LEGEND_ADMIN_ORIGIN` on
  the server: CORS, no credentials). Data: TanStack Query (Live and the chat
  refresh every 10 s, the dashboard every minute). Nothing refreshes while the tab
  is hidden or nobody has touched the portal for 10 minutes
  (`apps/admin/src/lib/idle.ts`); what is on screen is read again as soon as
  someone is back. The server, for its part, answers the portal a few requests at
  a time and reads the metrics and analytics at most every 30 s, so the portal
  never holds up the players' games.
- **Security:** the page's Content Security Policy is a `<meta>` SvelteKit writes
  with the hashes of its two inline scripts (`csp` in `apps/admin/vite.config.ts`):
  only the portal's own scripts run, styles come only from its files, and the only
  server it talks to is the API. `apps/admin/static/_headers` adds the rest (no
  frames, no referrer, never in a search engine; `robots.txt` turns every crawler
  away). Being an origin of its own, nothing of the website's can read what the
  portal keeps in the browser.
- **Languages:** Português (Brasil), English and Español. English is the key:
  every text goes through `t("…")`, `tf("…", {…})`, `tn(n, "…", "…")` or `msg("…")`;
  `apps/admin/src/lib/i18n/pt-BR.json` and `es.json` hold the translations, each
  loaded only when chosen, and `pnpm test` checks that every text has both, with
  the same placeholders.
- **Flags:** `apps/admin/static/flags.png` is the game's flag atlas
  (`crates/client/assets/flags.png`), in the order of `apps/admin/src/lib/countries.ts`
  (`COUNTRIES` in the game's `crates/proto/src/countries.rs`). Copy both again when
  the game adds a country.
- **The look:** one design system in `apps/admin/src/lib/styles/app.css` (tokens for
  both themes, Geist, every shared class; an area's own styles beside it) and the
  shared parts in `apps/admin/src/lib/ui/` (buttons, cards, KPIs with a sparkline and
  a change, tables that turn into cards on a phone, dialogs and menus on bits-ui,
  and charts in SVG: bars, lines, stacks, a donut, a heat map, the world). The
  sidebar's groups fold and the sidebar folds to a rail of icons (`[`), remembered
  per browser.
- **The command palette** (Ctrl+K or ⌘K, and `/`): players by name, `#123` for a
  game, an IP address for the accounts behind it (administrators), any page or a
  place inside one, and actions (theme, language, sign out); the players opened
  lately come first.
- **Where players are:** by the country of their profile (the one each player
  chose; nothing is worked out from where they connect), on a map of the world
  drawn from `apps/admin/src/lib/world-map.json` (Natural Earth, public domain,
  made by `scripts/make-world-map.mjs`), loaded only by the screens that show it.
  The addresses (IP) players register and connect from are for administrators
  only; moderators see which accounts share one, not the address.
- **On a phone:** it installs as an app (Add to Home Screen):
  `apps/admin/static/manifest.webmanifest`, icons in `apps/admin/static/admin-icons/`
  (made from `apps/admin/static/icon.svg` by `scripts/make-admin-icons.mjs`), and a
  small service worker (`apps/admin/src/service-worker/`) that keeps the build's
  files (named by their content) and nothing from the API; without a connection
  it shows `offline.html`.

## Running it

Requires Node.js 24 (`.node-version`) and pnpm (the version in `package.json`'s
`packageManager`; `corepack enable` provides it).

```bash
pnpm install
```

The website, on http://localhost:4321:

```bash
pnpm dev:site
```

The portal, on http://localhost:5173, against a game server running on this
computer (from the game's repository; the account in `SNOOK_LEGEND_ADMINS` must
exist already, made in the game):

```bash
SNOOK_LEGEND_IN_MEMORY=1 SNOOK_LEGEND_ADMIN_ORIGIN=http://localhost:5173 SNOOK_LEGEND_ADMINS=yourname cargo run -p snook_legend_server
```

and here, with `PUBLIC_API_URL=http://localhost:7878` in `apps/admin/.env` (see
`apps/admin/.env.example`):

```bash
pnpm dev:admin
```

With made-up players instead (two dozen accounts, a dozen online, games, reports,
a month of activity), from the game's repository:

```bash
SNOOK_LEGEND_ADMINS=Ana SNOOK_LEGEND_ADMIN_ORIGIN=http://localhost:5173 cargo run -p snook_legend_server --example ux_seed
```

It writes an administrator's portal session to `portal-tokens.txt`
(`Ana=<token>`): put the token in the tab's session storage under
`snook-legend-admin` (the browser's console:
`sessionStorage.setItem("snook-legend-admin", "<token>")`) and reload.

Before committing, all of these must pass:

```bash
pnpm lint
```

```bash
pnpm check
```

```bash
pnpm test
```

```bash
pnpm build
```

The builds go to `apps/site/dist/` and `apps/admin/build/`; `pnpm --filter site
preview` or `pnpm --filter admin preview` serves one as Cloudflare will (Wrangler,
with its `_headers` and `_redirects`). While building, the website reads the latest
release from the GitHub API (set `GITHUB_TOKEN` to avoid its rate limit); without
network access, it uses `FALLBACK_RELEASE` in `apps/site/src/lib/release.ts`.

New versions of dependencies are installed only a day after they were published
(`minimumReleaseAge` in `pnpm-workspace.yaml`).

## Deploying

Both Workers are built and deployed by Cloudflare's **Workers Builds** from this
repository: every push to `main` publishes them, and every other branch gets a
preview version of its own. GitHub Actions (`.github/workflows/ci.yml`) only checks
each push and pull request (lint, types, tests, builds).

**The two Workers** (Cloudflare → Workers & Pages → Create → Import a repository →
this repository, once for each; the name must be the one in its `wrangler.jsonc`):

| Setting | Website | Portal |
|---|---|---|
| Worker name | `website-snooklegend` | `snooklegend-admin` |
| Root directory | `/` (the repository) | `/` (the repository) |
| Build command | `pnpm --filter site build` | `pnpm --filter admin build` |
| Deploy command | `pnpm exec wrangler deploy -c apps/site/wrangler.jsonc` | `pnpm exec wrangler deploy -c apps/admin/wrangler.jsonc` |
| Non-production branch deploy command | `pnpm exec wrangler versions upload -c apps/site/wrangler.jsonc` | `pnpm exec wrangler versions upload -c apps/admin/wrangler.jsonc` |
| Build variables and secrets (Settings → Build) | `GITHUB_TOKEN` (secret, read-only), and the optional ones in `apps/site/.env.example`: `LEGAL_*` as secrets | `PUBLIC_API_URL` only for another server |

Workers Builds reads the Node.js version from `.node-version` and pnpm's from
`packageManager`. A build's variables reach only the build: neither Worker has any
at run time, since neither runs code.

**The domains**, once the DNS of snooklegend.app is on Cloudflare (its
nameservers): each Worker → Settings → Domains & Routes → Add → Custom domain:
`snooklegend.app` for the website, `admin.snooklegend.app` for the portal
(Cloudflare makes the records and the certificates). `www.snooklegend.app` → a
redirect rule to `https://snooklegend.app`, keeping the path. The game server's
`api.snooklegend.app` stays a record pointing at Render, DNS only.

**The game server** must allow the portal's origin:
`SNOOK_LEGEND_ADMIN_ORIGIN=https://admin.snooklegend.app`. A preview's address is a
different origin: its portal can't call the API, by design.

**Following the game's releases:** the website shows the latest release as it was
when it was built. The download links always lead to the latest one, but the version
number, sizes and checksums are the ones of the build: after publishing a version of
the game, build the website again (in Cloudflare, `website-snooklegend` → Deployments,
the latest build's menu), or push anything to `main`.

Optionally, Cloudflare Access (Zero Trust, free for a small team) can ask for an
e-mail code before the portal's files are even served, a second lock in front of
the portal's own sign-in.

## Promotion

Where the game is published and promoted, the accounts it has, what was done so
far and the plan in progress are written in the game's repository, in Portuguese:
[`docs/MARKETING.md`](https://github.com/allansomensi/snook-legend/blob/main/docs/MARKETING.md),
with `MARKETING-LOG.md` (the diary) and `MARKETING-PLAN.md` (the plan) beside it.
Read it before changing anything here to promote the game. What this site does
for it:

- **The game's page** (`/`, `/pt/`, `/es/`): a visitor on a computer gets the right
  download, the Microsoft Store or itch.io; on a phone, a way to send the link to
  a computer. It shows no trailer yet.
- **The official profiles** (`SOCIAL_PROFILES` in `apps/site/src/lib/site.ts`):
  Bluesky, Instagram, Facebook, X, Threads, TikTok and YouTube, in the footer and
  the structured data. A new account is one line there and its icon in
  `apps/site/src/lib/brand-icons.ts`; write it in the game's `docs/MARKETING.md` too.
- **The visits** are counted by Cloudflare Web Analytics (pages, where visitors came
  from, countries): there are no events, so a click on a download button isn't
  counted; the downloads themselves are counted by GitHub (each release's assets)
  and the Microsoft Store.

The page of the test on Android (`/android/`, `/pt/android/`, `/es/android/`) is
gone and leads to the home page. The game is on Google Play since 21/12/2026
(`PLAY_STORE_URL` in `apps/site/src/lib/site.ts`): on an Android phone the
download buttons lead there (`apps/site/src/components/DownloadButton.svelte`)
and the phone's notice stays for iPhones (`MobileNotice.svelte`); every visitor
sees it under the download chooser, and the structured data lists
it as an offer.

## Changing things

| What | Where |
|---|---|
| The website's texts (all three languages) | `apps/site/src/i18n/en.ts`, `pt.ts`, `es.ts` |
| Links, file names, the Microsoft Store, Google Play and itch.io pages, the official profiles | `apps/site/src/lib/site.ts` |
| Colours, fonts, buttons | `apps/site/src/styles/global.css` (`@theme`) |
| Sections of the home page | `apps/site/src/views/Home.astro`, `apps/site/src/components/home/` |
| The rules guide's animated tables | `apps/site/src/lib/scenes.ts`, `apps/site/src/components/rules/` |
| The website's pictures (from the game's repository) | `python3 scripts/make-assets.py ../snook-legend`; screenshots: `scripts/make-shots.py` |
| The rules texts, the profile pictures (from the game's repository) | `python3 scripts/sync-game-data.py ../snook-legend` |
| The portal's texts | `apps/admin/src/lib/i18n/pt-BR.json`, `es.json` (English is in the code) |
| The portal's sidebar and its pages | `apps/admin/src/lib/nav.ts`, `apps/admin/src/routes/(portal)/` |

The Microsoft Store's page is `MS_STORE_URL` (`PUBLIC_MS_STORE_URL` replaces it when
building).

A new language on the website: copy `apps/site/src/i18n/en.ts`, translate it, add it
to `LOCALES` in `apps/site/src/i18n/index.ts`, its addresses to
`apps/site/src/lib/routes.ts`, and its screenshots to `apps/site/public/shots/<code>/`.

## Stack

[Astro](https://astro.build) 7, [Svelte](https://svelte.dev) 5 and
[SvelteKit](https://svelte.dev/docs/kit) 3, TypeScript (strict),
[Tailwind CSS](https://tailwindcss.com) 4 (the website), [TanStack Query](https://tanstack.com/query),
[bits-ui](https://bits-ui.com) (dialogs and menus) and [Lucide](https://lucide.dev) icons
(the portal), [Vitest](https://vitest.dev), ESLint; served by
[Cloudflare Workers](https://developers.cloudflare.com/workers/static-assets/) (static
assets only), built by Workers Builds. Fonts: Bricolage Grotesque, Geist and Geist Mono.

## License

[MIT](LICENSE). The screenshots and art come from the game's repository.
