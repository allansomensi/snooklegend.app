// Structured data (JSON-LD, schema.org) for search engines: who makes the
// game, the site, the game itself, the way to each page, the questions a
// page answers and the rules guide. Everything here is true of the game and
// the site: no ratings or reviews that nobody gave.
//
// The nodes have fixed `@id`s, so any page can point at them ("this page is
// part of the site") without repeating them.

import { getDict, LOCALE_INFO, LOCALES, type Locale } from "../i18n";
import type { ReleaseInfo } from "./release";
import { pagePath, type PageKey } from "./routes";
import { RULES_UPDATED } from "./rules-guide";
import { SHOTS, shotCaption } from "./shots";
import { ASSETS, GITHUB_URL, ITCH_URL, latestAsset, MS_STORE_URL, PLAY_STORE_URL, SITE_NAME, SITE_URL, socialProfiles } from "./site";

export const ORG_ID = `${SITE_URL}/#organization`;
export const WEBSITE_ID = `${SITE_URL}/#website`;
export const GAME_ID = `${SITE_URL}/#game`;
const LOGO_ID = `${SITE_URL}/#logo`;
const CONTEXT = "https://schema.org";

type Node = Record<string, unknown>;

/** The Microsoft Store's page for the game (if `MS_STORE_URL` is a product page, not a search). */
const storePage = () => (/^https:\/\/apps\.microsoft\.com\/detail\//.test(MS_STORE_URL) ? MS_STORE_URL : null);

/** Snook Legend, who makes the game and the site, with its official profiles. */
export function organization() {
  return {
    "@type": "Organization",
    "@id": ORG_ID,
    name: SITE_NAME,
    url: `${SITE_URL}/`,
    logo: { "@type": "ImageObject", "@id": LOGO_ID, url: `${SITE_URL}/brand/icon-512.png`, width: 512, height: 512, caption: SITE_NAME },
    image: { "@id": LOGO_ID },
    sameAs: socialProfiles().map((p) => p.url),
  };
}

/** The site, in its three languages. */
export function website() {
  return {
    "@type": "WebSite",
    "@id": WEBSITE_ID,
    url: `${SITE_URL}/`,
    name: SITE_NAME,
    alternateName: "snooklegend.app",
    inLanguage: LOCALES.map((l) => LOCALE_INFO[l].htmlLang),
    publisher: { "@id": ORG_ID },
  };
}

type Offer = { "@type": "Offer"; price: "0"; priceCurrency: "USD"; availability: string; url: string; seller?: Node };

/** The game: a free 3D eight-ball pool game for Windows, macOS, Linux and Android. */
export function videoGame(locale: Locale, release: ReleaseInfo) {
  const t = getDict(locale);
  const home = SITE_URL + pagePath(locale, "home");
  const download = SITE_URL + pagePath(locale, "download");
  const msi = release.assets[ASSETS.winMsi]?.size;
  const store = storePage();
  const offers: Offer[] = [
    { "@type": "Offer", price: "0", priceCurrency: "USD", availability: "https://schema.org/InStock", url: download },
    ...(store
      ? [{ "@type": "Offer" as const, price: "0" as const, priceCurrency: "USD" as const, availability: "https://schema.org/InStock", url: store, seller: { "@type": "Organization", name: "Microsoft Store" } }]
      : []),
    { "@type": "Offer", price: "0", priceCurrency: "USD", availability: "https://schema.org/InStock", url: PLAY_STORE_URL, seller: { "@type": "Organization", name: "Google Play" } },
  ];
  return {
    "@type": ["VideoGame", "SoftwareApplication"],
    "@id": GAME_ID,
    name: SITE_NAME,
    url: home,
    description: t.meta.description,
    image: `${SITE_URL}/og.jpg`,
    screenshot: SHOTS.map((name) => ({
      "@type": "ImageObject",
      url: `${SITE_URL}/shots/${locale}/${name}-1920.webp`,
      width: 1920,
      height: 1080,
      caption: shotCaption(t.gallery.items, name),
    })),
    applicationCategory: "GameApplication",
    applicationSubCategory: "Billiards",
    genre: ["Sports", "Billiards", "Pool"],
    gamePlatform: ["PC", "Windows", "macOS", "Linux", "Android"],
    operatingSystem: "Windows 10, Windows 11, macOS 11+, Linux, Android 8.0+",
    playMode: ["SinglePlayer", "MultiPlayer"],
    storageRequirements: "25 MB",
    softwareVersion: release.version,
    datePublished: release.date,
    dateModified: release.date,
    downloadUrl: latestAsset(ASSETS.winMsi),
    installUrl: download,
    ...(msi ? { fileSize: `${Math.round(msi / (1024 * 1024))} MB` } : {}),
    isAccessibleForFree: true,
    // Free, from this site, the Microsoft Store and Google Play.
    offers,
    author: { "@id": ORG_ID },
    publisher: { "@id": ORG_ID },
    license: "https://opensource.org/licenses/MIT",
    // The game's own pages elsewhere: its source, its Microsoft Store, Google Play and itch.io pages.
    sameAs: [GITHUB_URL, ...(store ? [store] : []), PLAY_STORE_URL, ITCH_URL],
  };
}

/** A question-and-answer list (the page's own, as shown on it). */
export function faqEntities(items: readonly { q: string; a: string }[]) {
  return items.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } }));
}

/** The way to an inner page from its language's home page. */
export function breadcrumbs(locale: Locale, page: PageKey, name: string) {
  const t = getDict(locale);
  const items = [
    { name: t.common.home, path: pagePath(locale, "home") },
    { name, path: pagePath(locale, page) },
  ];
  return {
    "@context": CONTEXT,
    "@type": "BreadcrumbList",
    itemListElement: items.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.name, item: SITE_URL + c.path })),
  };
}

/** A page of the site, part of the site and about the game. */
function webPage(locale: Locale, page: PageKey, name: string, description: string, types: string | string[] = "WebPage") {
  const url = SITE_URL + pagePath(locale, page);
  return {
    "@type": types,
    "@id": `${url}#webpage`,
    url,
    name,
    description,
    inLanguage: LOCALE_INFO[locale].htmlLang,
    isPartOf: { "@id": WEBSITE_ID },
    about: { "@id": GAME_ID },
  };
}

/** The home page: the organization, the site, the game, and the page itself with its questions. */
export function homeGraph(locale: Locale, release: ReleaseInfo) {
  const t = getDict(locale);
  return {
    "@context": CONTEXT,
    "@graph": [
      organization(),
      website(),
      videoGame(locale, release),
      {
        ...webPage(locale, "home", t.meta.title, t.meta.description, ["WebPage", "FAQPage"]),
        mainEntity: faqEntities(t.faq.items),
        primaryImageOfPage: { "@type": "ImageObject", url: `${SITE_URL}/og.jpg`, width: 1200, height: 630 },
      },
    ],
  };
}

/** The home page's questions about getting the game onto the computer (the SmartScreen warning… uninstalling). */
export const INSTALL_QUESTIONS = [1, 2, 3, 4, 5, 6] as const;

export function installQuestions(locale: Locale) {
  const items = getDict(locale).faq.items;
  return INSTALL_QUESTIONS.flatMap((i) => items[i] ?? []);
}

/** The download page: the game, and the page with its questions about installing. */
export function downloadGraph(locale: Locale, release: ReleaseInfo) {
  const p = getDict(locale).downloadPage;
  return [
    {
      "@context": CONTEXT,
      "@graph": [
        videoGame(locale, release),
        { ...webPage(locale, "download", p.title, p.description, ["WebPage", "FAQPage"]), mainEntity: faqEntities(installQuestions(locale)) },
      ],
    },
    breadcrumbs(locale, "download", p.shortTitle),
  ];
}

/** The rules guide: an article, with its questions. */
export function rulesGraph(locale: Locale) {
  const g = getDict(locale).guide;
  const url = SITE_URL + pagePath(locale, "rules");
  return [
    {
      "@context": CONTEXT,
      "@type": "Article",
      "@id": `${url}#article`,
      headline: g.title,
      description: g.description,
      inLanguage: LOCALE_INFO[locale].htmlLang,
      url,
      mainEntityOfPage: url,
      isPartOf: { "@id": WEBSITE_ID },
      image: `${SITE_URL}/og.jpg`,
      dateModified: `${RULES_UPDATED}T12:00:00Z`,
      author: { "@type": "Organization", "@id": ORG_ID, name: SITE_NAME, url: `${SITE_URL}/` },
      publisher: { "@type": "Organization", "@id": ORG_ID, name: SITE_NAME, logo: { "@type": "ImageObject", url: `${SITE_URL}/brand/icon-512.png` } },
      about: [
        { "@type": "Thing", name: "Eight-ball", sameAs: "https://en.wikipedia.org/wiki/Eight-ball" },
        { "@type": "Thing", name: g.brTitle },
        { "@type": "Thing", name: g.wpaTitle },
      ],
    },
    { "@context": CONTEXT, "@type": "FAQPage", mainEntity: faqEntities(g.faq) },
    breadcrumbs(locale, "rules", g.shortTitle),
  ];
}

/** JSON for a `<script type="application/ld+json">`: no `<` that could end the element. */
export function jsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
