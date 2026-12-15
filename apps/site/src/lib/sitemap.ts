// The sitemap for search engines: every page meant for them, in each
// language, each listing all of them (hreflang). A date is given only where
// it is known (a page's text, a release), so search engines can trust the
// ones there are. The account pages say `noindex` and aren't in it.

import { LOCALES, type Locale } from "../i18n";
import { LEGAL_UPDATED } from "./legal";
import type { ReleaseInfo } from "./release";
import { languagesOf, pagePath, type PageKey } from "./routes";
import { RULES_UPDATED } from "./rules-guide";
import { SHOTS } from "./shots";
import { SITE_URL } from "./site";

type Entry = {
  url: string;
  lastmod: string;
  changefreq: "weekly" | "monthly" | "yearly";
  priority: number;
  languages: Record<string, string>;
  images: string[];
};

/** The screenshots on a language's home page (in that language). */
const homeImages = (l: Locale) => [`${SITE_URL}/og.jpg`, ...SHOTS.map((s) => `${SITE_URL}/shots/${l}/${s}-1920.webp`)];

/** The pages of the sitemap. */
export function sitemapEntries(release: ReleaseInfo): Entry[] {
  const page = (key: PageKey, rest: Omit<Entry, "url" | "languages" | "priority" | "images">, priority: (l: Locale) => number, images?: (l: Locale) => string[]) => {
    const languages = languagesOf(key);
    return LOCALES.map((l) => ({ url: SITE_URL + pagePath(l, key), ...rest, priority: priority(l), languages, images: images?.(l) ?? [] }));
  };
  const same = (n: number) => () => n;
  return [
    ...page("home", { lastmod: release.date, changefreq: "weekly" }, (l) => (l === "en" ? 1 : 0.9), homeImages),
    ...page("download", { lastmod: release.date, changefreq: "weekly" }, same(0.9)),
    ...page("rules", { lastmod: `${RULES_UPDATED}T12:00:00Z`, changefreq: "monthly" }, same(0.8)),
    ...page("privacy", { lastmod: `${LEGAL_UPDATED.privacy}T12:00:00Z`, changefreq: "yearly" }, same(0.3)),
    ...page("terms", { lastmod: `${LEGAL_UPDATED.terms}T12:00:00Z`, changefreq: "yearly" }, same(0.3)),
  ];
}

const xml = (s: string) => s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");

/** The sitemap's XML. */
export function sitemapXml(release: ReleaseInfo): string {
  const urls = sitemapEntries(release).map((e) =>
    [
      "<url>",
      `<loc>${xml(e.url)}</loc>`,
      ...Object.entries(e.languages).map(([lang, href]) => `<xhtml:link rel="alternate" hreflang="${xml(lang)}" href="${xml(href)}" />`),
      ...e.images.map((src) => `<image:image><image:loc>${xml(src)}</image:loc></image:image>`),
      `<lastmod>${xml(new Date(e.lastmod).toISOString())}</lastmod>`,
      `<changefreq>${e.changefreq}</changefreq>`,
      `<priority>${e.priority}</priority>`,
      "</url>",
    ].join("\n"),
  );
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">',
    ...urls,
    "</urlset>",
    "",
  ].join("\n");
}
