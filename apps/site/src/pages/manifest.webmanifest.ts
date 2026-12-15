// /manifest.webmanifest: the site as an app (in English, its default language).
import type { APIRoute } from "astro";
import en from "../i18n/en";
import { THEME_COLOR } from "../lib/metadata";
import { SITE_NAME } from "../lib/site";

export const GET: APIRoute = () =>
  new Response(
    JSON.stringify({
      id: "/",
      name: SITE_NAME,
      short_name: SITE_NAME,
      description: en.meta.description,
      lang: "en",
      dir: "ltr",
      start_url: "/",
      scope: "/",
      display: "standalone",
      background_color: THEME_COLOR,
      theme_color: THEME_COLOR,
      categories: ["games", "sports", "entertainment"],
      icons: [
        { src: "/brand/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
        { src: "/brand/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      ],
    }),
    { headers: { "Content-Type": "application/manifest+json" } },
  );
