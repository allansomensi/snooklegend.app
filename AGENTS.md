## The stack is newer than your training data

A pnpm workspace with two apps, each built to static files and served by a Cloudflare Worker that has no code of its own (static assets only):

- `apps/site`: the website, snooklegend.app. Astro 7 (fully static), Svelte 5 islands, Tailwind CSS 4.
- `apps/admin`: the staff portal, admin.snooklegend.app. SvelteKit 3 as a single-page app (`@sveltejs/adapter-static`), Svelte 5 runes, TanStack Query, bits-ui. It talks to the game server's staff API from the browser.

Their APIs changed: SvelteKit 3 has no `svelte.config.js` (its options are in `vite.config.ts`), reads `$app/state` and `$app/env/public` (no stores, no `$env`), and its tsconfig extends `$app/tsconfig`. Read the current docs (svelte.dev/docs/kit, svelte.dev/docs/svelte, docs.astro.build) before writing code, and heed deprecation notices.

Keep to the project's rules: TypeScript strict, pnpm only (`minimumReleaseAge` holds new versions back a day), a strict Content Security Policy (no inline script or style the build doesn't hash), and secrets only as Workers Builds secrets, never in the code. `pnpm lint`, `pnpm check`, `pnpm test` and `pnpm build` must pass.

## Promoting the game

Before changing anything here to promote the game (the links to stores and social profiles, the page of the test on Android, the words that present the game), read [`docs/MARKETING.md`](https://github.com/allansomensi/snook-legend/blob/main/docs/MARKETING.md) in the game's repository, in Portuguese: where the game is published, the accounts it has (two were banned: don't use them or make new ones), the owner's rules (no face, none of his personal social networks, little money) and what was done so far. The README's "Promotion" section says what this site does for it. After promotion work, add an entry to the game's `docs/MARKETING-LOG.md`.
