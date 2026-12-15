import { createHash } from "node:crypto";
import svelte from "@astrojs/svelte";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig, envField, fontProviders } from "astro/config";
import { BOOT_SCRIPT } from "./src/lib/boot";

// The website of Snook Legend: every page is plain HTML made at build time,
// served by a Cloudflare Worker that only serves files (wrangler.jsonc).
// Nothing runs on a server; the only requests the pages make are the
// account pages' to the game server, and only when a player uses them, and
// Cloudflare Web Analytics' count of the visit (no cookies).

const API_URL = (process.env.PUBLIC_API_URL || "https://api.snooklegend.app").replace(/\/+$/, "");
const sha256 = (text: string): `sha256-${string}` => `sha256-${createHash("sha256").update(text).digest("base64")}`;

/** A variable font from its npm package (Latin covers English, Portuguese and Spanish). */
const variable = (pkg: string, file: string, weight: string) => ({
  weight,
  style: "normal" as const,
  src: [`./node_modules/@fontsource-variable/${pkg}/files/${file}`] as [string],
});

export default defineConfig({
  site: "https://snooklegend.app",
  output: "static",
  trailingSlash: "always",
  build: { format: "directory" },
  integrations: [svelte()],
  // No code blocks on the site: no syntax highlighter (Shiki writes inline styles).
  markdown: { syntaxHighlight: false },
  vite: {
    plugins: [tailwindcss()],
    build: {
      // Scripts and style sheets as files of their own, never inline: the
      // Content Security Policy allows the site's files ('self'), and inline
      // code only by hash (the boot script, and Astro's own island loader).
      assetsInlineLimit: 0,
      // The browsers Tailwind supports: keeps the -webkit- prefixes Safari 16 needs.
      cssTarget: ["chrome111", "edge111", "firefox114", "safari16.4", "ios16.4"],
    },
  },
  env: {
    schema: {
      PUBLIC_API_URL: envField.string({ context: "client", access: "public", default: API_URL }),
      PUBLIC_MS_STORE_URL: envField.string({ context: "client", access: "public", optional: true }),
      GITHUB_TOKEN: envField.string({ context: "server", access: "secret", optional: true }),
      GOOGLE_SITE_VERIFICATION: envField.string({ context: "server", access: "public", optional: true }),
      BING_SITE_VERIFICATION: envField.string({ context: "server", access: "public", optional: true }),
      LEGAL_CONTROLLER: envField.string({ context: "server", access: "secret", optional: true }),
      LEGAL_DOCUMENT: envField.string({ context: "server", access: "secret", optional: true }),
      LEGAL_ADDRESS: envField.string({ context: "server", access: "secret", optional: true }),
      LEGAL_CONTACT: envField.string({ context: "server", access: "secret", optional: true }),
    },
  },
  fonts: [
    {
      provider: fontProviders.local(),
      name: "Geist",
      cssVariable: "--font-body",
      fallbacks: ["ui-sans-serif", "system-ui", "sans-serif"],
      options: { variants: [variable("geist", "geist-latin-wght-normal.woff2", "100 900")] },
    },
    {
      provider: fontProviders.local(),
      name: "Bricolage Grotesque",
      cssVariable: "--font-display-face",
      fallbacks: ["ui-sans-serif", "system-ui", "sans-serif"],
      options: { variants: [variable("bricolage-grotesque", "bricolage-grotesque-latin-wght-normal.woff2", "200 800")] },
    },
    {
      provider: fontProviders.local(),
      name: "Geist Mono",
      cssVariable: "--font-code",
      fallbacks: ["ui-monospace", "monospace"],
      options: { variants: [variable("geist-mono", "geist-mono-latin-wght-normal.woff2", "100 900")] },
    },
  ],
  security: {
    csp: {
      directives: [
        "default-src 'self'",
        "img-src 'self' data:",
        "font-src 'self'",
        // The account pages (a new password, the recovery e-mail) talk to the game server;
        // Cloudflare Web Analytics sends its count of the visit (Base.astro).
        `connect-src 'self' ${new URL(API_URL).origin} https://cloudflareinsights.com`,
        "object-src 'none'",
        "base-uri 'none'",
        "form-action 'self'",
        "upgrade-insecure-requests",
      ],
      // The site's own scripts, Cloudflare Web Analytics' and, by hash, the inline ones.
      scriptDirective: { resources: ["'self'", "https://static.cloudflareinsights.com"], hashes: [sha256(BOOT_SCRIPT)] },
      // Style attributes (sizes, colours) are allowed; style sheets only from the site or by hash.
      styleDirective: {
        resources: [
          { resource: "'self'", kind: "element" },
          { resource: "'unsafe-inline'", kind: "attribute" },
        ],
      },
    },
  },
});
