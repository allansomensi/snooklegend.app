// What search engines and social networks read in every page's <head>: the
// title (" | Snook Legend" after it), the description, the canonical address
// and the same page in the other languages (hreflang), the cards for social
// networks and the robots' instructions. src/layouts/Base.astro writes it.

import { getDict, LOCALE_INFO, LOCALES, type Locale } from "../i18n";
import { LEGAL_UPDATED } from "./legal";
import { languagesOf, pagePath, type PageKey } from "./routes";
import { RULES_UPDATED } from "./rules-guide";
import { SITE_NAME, SITE_URL, type LegalDoc } from "./site";

/** The colour of the browser's bar, and the page behind everything. */
export const THEME_COLOR = "#040907";

/** What every page's title is followed by (the home pages' titles start with the name instead). */
export const TITLE_SUFFIX = ` | ${SITE_NAME}`;

/** The site's picture for social networks (1200×630): a pool table in a dim pool hall. */
export const OG_IMAGE = { url: `${SITE_URL}/og.jpg`, width: 1200, height: 630, type: "image/jpeg" } as const;

/** For search engines: indexed, with large image previews and full snippets (Google reads `googlebot`). */
export const ROBOTS_INDEX = { robots: "index, follow", googlebot: "index, follow, max-video-preview:-1, max-image-preview:large, max-snippet:-1" };
/** Kept out of search results (its links are still followed). */
export const ROBOTS_NOINDEX = { robots: "noindex, follow", googlebot: "noindex, follow" };

export type PageHead = {
  locale: Locale;
  /** The whole `<title>`. */
  title: string;
  description: string;
  /** The canonical address (absolute), or none (a page that isn't there). */
  canonical: string | null;
  /** `hreflang` → the same page in that language (absolute). */
  alternates: Record<string, string>;
  type: "website" | "article";
  /** When an article last changed (ISO 8601). */
  modified?: string;
  robots: { robots: string; googlebot: string };
  /** The `og:locale` of the page, and of its other languages. */
  ogLocale: string;
  ogAlternates: string[];
};

/**
 * A page's head: its title (`absoluteTitle` keeps it as it is, otherwise
 * " | Snook Legend" goes after it), description, canonical address and the
 * same page in the other languages.
 */
export function pageHead({
  locale,
  page,
  title,
  description,
  absoluteTitle = false,
  type = "website",
  modified,
  index = true,
}: {
  locale: Locale;
  page: PageKey;
  title: string;
  description: string;
  absoluteTitle?: boolean;
  type?: "website" | "article";
  modified?: string;
  index?: boolean;
}): PageHead {
  return {
    locale,
    title: absoluteTitle ? title : `${title}${TITLE_SUFFIX}`,
    description,
    canonical: SITE_URL + pagePath(locale, page),
    alternates: languagesOf(page),
    type,
    ...(modified ? { modified } : {}),
    robots: index ? ROBOTS_INDEX : ROBOTS_NOINDEX,
    ogLocale: LOCALE_INFO[locale].og,
    ogAlternates: LOCALES.filter((l) => l !== locale).map((l) => LOCALE_INFO[l].og),
  };
}

/** A page that isn't there: its title, out of search results, no address of its own. */
export function notFoundHead(locale: Locale, title: string, description: string): PageHead {
  return {
    locale,
    title,
    description,
    canonical: null,
    alternates: {},
    type: "website",
    robots: ROBOTS_NOINDEX,
    ogLocale: LOCALE_INFO[locale].og,
    ogAlternates: [],
  };
}

/** The head of each page of the site. */
export function headOf(locale: Locale, page: PageKey): PageHead {
  const t = getDict(locale);
  switch (page) {
    case "home":
      return pageHead({ locale, page, title: t.meta.title, description: t.meta.description, absoluteTitle: true });
    case "download":
      return pageHead({ locale, page, title: t.downloadPage.title, description: t.downloadPage.description });
    case "rules":
      return pageHead({ locale, page, title: t.guide.title, description: t.guide.description, type: "article", modified: `${RULES_UPDATED}T12:00:00Z` });
    case "privacy":
    case "terms":
      return legalHead(locale, page);
    case "resetPassword":
      return pageHead({ locale, page, title: t.account.reset.title, description: t.account.reset.description, index: false });
    case "confirmEmail":
      return pageHead({ locale, page, title: t.account.confirm.title, description: t.account.confirm.description, index: false });
  }
}

function legalHead(locale: Locale, doc: LegalDoc): PageHead {
  const t = getDict(locale);
  return pageHead({
    locale,
    page: doc,
    title: t.legal[doc],
    description: doc === "privacy" ? t.legal.privacyDescription : t.legal.termsDescription,
    type: "article",
    modified: `${LEGAL_UPDATED[doc]}T12:00:00Z`,
  });
}
