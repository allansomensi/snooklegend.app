import type { NextConfig } from "next";
import { siteCsp } from "./src/lib/csp";

// One app on Vercel: the website (/, /pt/, /es/…, prerendered at build time
// and served from the CDN) and the staff portal (/admin, rendered per
// request: each page gets its own nonce for the Content Security Policy, see
// src/proxy.ts). In production the portal has its own address,
// admin.snooklegend.app (NEXT_PUBLIC_ADMIN_HOST, see src/admin/lib/portal.ts),
// served by the same app. The game server (the API) runs elsewhere:
// NEXT_PUBLIC_API_URL.

// The portal's own host (admin.…): every path of it is the portal's.
const portalHost = { type: "host" as const, value: "admin\\..+" };
const nextConfig: NextConfig = {
  trailingSlash: true,
  images: { unoptimized: true },
  poweredByHeader: false,
  // One 404 page for the whole site (there are several root layouts).
  experimental: { globalNotFound: true },
  reactStrictMode: true,
  async redirects() {
    return [
      // A player's page in Portuguese is `/jogador/<name>/` (the address the
      // game shares); the one the other pages' scheme would give goes there.
      { source: "/pt/jogador/:name", destination: "/jogador/:name/", permanent: true },
    ];
  },
  async headers() {
    const common = [
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "Strict-Transport-Security", value: "max-age=31536000" },
    ];
    // The site's pictures and icons keep their names when they change, so
    // they're kept a week, and used a month longer while checked again.
    const pictures = [{ key: "Cache-Control", value: "public, max-age=604800, stale-while-revalidate=2592000" }];
    return [
      {
        source: "/:path*",
        headers: [...common, { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" }, { key: "X-Frame-Options", value: "DENY" }],
      },
      {
        // The website's pages: their Content Security Policy (src/lib/csp.ts).
        // The staff portal's is set for each page in src/proxy.ts, never both.
        source: "/((?!admin(?:/|$)).*)",
        missing: [portalHost],
        headers: [{ key: "Content-Security-Policy", value: siteCsp() }],
      },
      { source: "/:dir(shots|art|avatars|opponents|brand|leagues)/:file*", headers: pictures },
      { source: "/:file(og\\.jpg|flags\\.png)", headers: pictures },
      // The staff portal: never in a frame, no referrer, never in a search
      // engine (at /admin on the website, and all of its own host).
      ...[{ source: "/admin/:path*" }, { source: "/:path*", has: [portalHost] }].map((where) => ({
        ...where,
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "no-referrer" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
        ],
      })),
    ];
  },
  // A player's picture for social networks (`…/card.png`) draws their
  // profile picture and their league's emblem, read from public/avatars and
  // public/leagues when it's made.
  outputFileTracingIncludes: { "/**/card.png": ["./public/avatars/*.webp", "./public/leagues/*.webp"] },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
