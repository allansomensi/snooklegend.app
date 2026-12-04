// Relative: next.config.ts loads this file too.
import { apiOrigin } from "../admin/lib/config";

/**
 * The website's Content Security Policy (next.config.ts; the staff portal's,
 * with a nonce for every page, is in src/proxy.ts). The website's pages are
 * prerendered, so there's no nonce: Next.js's inline scripts and the page's
 * boot script need 'unsafe-inline'. Everything else comes from the site,
 * except what the browser asks two servers for.
 */
export function siteCsp(): string {
  const dev = process.env.NODE_ENV === "development";
  return [
    "default-src 'self'",
    `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ""}`,
    // The pages set sizes, colours and the flags as style attributes.
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self'",
    // The game server's API (the ranking, the account pages) and GitHub's (a
    // release newer than the build). Vercel Web Analytics is on the site's
    // own origin (/_vercel/insights).
    `connect-src 'self' ${apiOrigin()} https://api.github.com${dev ? " ws:" : ""}`,
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    ...(dev ? [] : ["upgrade-insecure-requests"]),
  ].join("; ");
}
