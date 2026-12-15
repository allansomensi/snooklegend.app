import { describe, expect, it } from "vitest";
import { getDict, LOCALE_INFO, LOCALES } from "../i18n";
import { headOf, TITLE_SUFFIX } from "./metadata";
import { FALLBACK_RELEASE } from "./release";
import { INDEXED_PAGES, PAGES, pagePath } from "./routes";
import { SITE_URL, SOCIAL_PROFILES } from "./site";
import { sitemapEntries, sitemapXml } from "./sitemap";
import { downloadGraph, homeGraph, jsonLd, ORG_ID, rulesGraph, videoGame } from "./structured-data";

describe("search engines", () => {
  it("gives every page a canonical address and the same alternates in every language", () => {
    for (const page of PAGES) {
      const all = LOCALES.map((l) => headOf(l, page));
      all.forEach((head, i) => {
        const locale = LOCALES[i] ?? "en";
        expect(head.canonical).toBe(SITE_URL + pagePath(locale, page));
        // Each version points at all of them, itself included, and English for everyone else.
        expect(head.alternates).toEqual(all[0]?.alternates);
        expect(Object.values(head.alternates)).toContain(SITE_URL + pagePath(locale, page));
      });
      expect(all[0]?.alternates).toMatchObject({
        "x-default": SITE_URL + pagePath("en", page),
        "pt-BR": SITE_URL + pagePath("pt", page),
        pt: SITE_URL + pagePath("pt", page),
      });
    }
  });

  it("puts the name after a page's title, but not twice on the home page", () => {
    expect(headOf("pt", "download").title).toBe(getDict("pt").downloadPage.title + TITLE_SUFFIX);
    for (const l of LOCALES) {
      const home = headOf(l, "home");
      expect(home.title).toBe(getDict(l).meta.title);
      expect(home.title.startsWith("Snook Legend")).toBe(true);
      expect(home.canonical).toBe(SITE_URL + LOCALE_INFO[l].path);
    }
  });

  it("keeps the account pages out of search results and out of the sitemap", () => {
    for (const l of LOCALES) {
      for (const page of PAGES) expect(headOf(l, page).robots.robots).toBe(INDEXED_PAGES.includes(page) ? "index, follow" : "noindex, follow");
    }
    const urls = sitemapEntries(FALLBACK_RELEASE).map((e) => e.url);
    expect(urls).toHaveLength(INDEXED_PAGES.length * LOCALES.length);
    expect(urls.some((u) => /password|senha|contrasena|email|correo/.test(u))).toBe(false);
    const xml = sitemapXml(FALLBACK_RELEASE);
    expect(xml).toContain('<xhtml:link rel="alternate" hreflang="x-default" href="https://snooklegend.app/" />');
    expect(xml).toContain("<image:loc>https://snooklegend.app/shots/pt/01-aim-1920.webp</image:loc>");
  });

  it("keeps titles and descriptions to what search results show", () => {
    for (const l of LOCALES) {
      const d = getDict(l);
      const titles = [d.meta.title, ...[d.guide.title, d.downloadPage.title].map((t) => t + TITLE_SUFFIX)];
      for (const t of titles) expect(t.length, t).toBeLessThanOrEqual(70);
      for (const desc of [d.meta.description, d.guide.description, d.downloadPage.description]) {
        expect(desc.length, desc).toBeGreaterThanOrEqual(70);
        expect(desc.length, desc).toBeLessThanOrEqual(175);
      }
    }
  });

  it("says only what's true about the game, with the official profiles", () => {
    const graph = homeGraph("pt", FALLBACK_RELEASE);
    const json = JSON.stringify(graph);
    // Valid JSON, and no ratings or reviews nobody gave.
    expect(JSON.parse(json)).toEqual(graph);
    expect(json).not.toMatch(/aggregateRating|"review"/);
    const org = graph["@graph"].find((n) => n["@id"] === ORG_ID) as { sameAs: string[] };
    expect(org.sameAs).toEqual(SOCIAL_PROFILES.filter((p) => p.url).map((p) => p.url));
    const game = videoGame("en", FALLBACK_RELEASE);
    expect(game.offers.every((o) => o.price === "0")).toBe(true);
    expect(game.screenshot).toHaveLength(getDict("en").gallery.items.length);
    expect(game.softwareVersion).toBe(FALLBACK_RELEASE.version);
    // The pages that show questions say so, and the guide is an article.
    expect(JSON.stringify(downloadGraph("es", FALLBACK_RELEASE))).toContain('"FAQPage"');
    expect(rulesGraph("en").map((n) => n["@type"])).toEqual(["Article", "FAQPage", "BreadcrumbList"]);
  });

  it("writes structured data that can't end its script element", () => {
    expect(jsonLd({ a: "</script><b>" })).toBe('{"a":"\\u003c/script>\\u003cb>"}');
    expect(JSON.parse(jsonLd({ a: "</script>" }))).toEqual({ a: "</script>" });
  });
});
