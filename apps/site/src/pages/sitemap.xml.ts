// /sitemap.xml, made at build time (lib/sitemap.ts).
import type { APIRoute } from "astro";
import { getLatestRelease } from "../lib/release";
import { sitemapXml } from "../lib/sitemap";

export const GET: APIRoute = async () =>
  new Response(sitemapXml(await getLatestRelease()), { headers: { "Content-Type": "application/xml; charset=utf-8" } });
