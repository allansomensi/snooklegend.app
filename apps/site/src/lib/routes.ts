// The site's pages and their address in each language. English lives at
// "/", Portuguese under "/pt/" and Spanish under "/es/", each with its own
// words. Every page of the build comes from this table (src/pages/), and
// so do the sitemap, the language switches and the `hreflang` alternates.

import { LOCALE_INFO, LOCALES, type Locale } from "../i18n";
import { LEGAL_SLUGS, SITE_URL } from "./site";

/** Each page's slug in each language (the home page has none). */
export const PAGE_SLUGS = {
  home: { en: "", pt: "", es: "" },
  download: { en: "download", pt: "baixar", es: "descargar" },
  rules: { en: "rules", pt: "regras", es: "reglas" },
  privacy: { en: LEGAL_SLUGS.en.privacy, pt: LEGAL_SLUGS.pt.privacy, es: LEGAL_SLUGS.es.privacy },
  terms: { en: LEGAL_SLUGS.en.terms, pt: LEGAL_SLUGS.pt.terms, es: LEGAL_SLUGS.es.terms },
  // Opened from the game ("Forgot your password?") and from the game
  // server's e-mails (crates/server/src/mail.rs in the game's repository has
  // these addresses too): change them together.
  resetPassword: { en: "reset-password", pt: "redefinir-senha", es: "restablecer-contrasena" },
  confirmEmail: { en: "confirm-email", pt: "confirmar-email", es: "confirmar-correo" },
} as const satisfies Record<string, Record<Locale, string>>;

export type PageKey = keyof typeof PAGE_SLUGS;
export const PAGES = Object.keys(PAGE_SLUGS) as PageKey[];

/** The pages for search engines (the account pages say `noindex` and stay out of the sitemap). */
export const INDEXED_PAGES: readonly PageKey[] = ["home", "download", "rules", "privacy", "terms"];

/** A page's address: `/`, `/rules/`, `/pt/regras/`, `/es/reglas/`… */
export function pagePath(locale: Locale, page: PageKey): string {
  const slug = PAGE_SLUGS[page][locale];
  return slug ? `${LOCALE_INFO[locale].path}${slug}/` : LOCALE_INFO[locale].path;
}

/** This page in each language (for the language switches). */
export function pathsOf(page: PageKey): Record<Locale, string> {
  return { en: pagePath("en", page), pt: pagePath("pt", page), es: pagePath("es", page) };
}

/**
 * `hreflang` alternates (absolute): each language, the same on every
 * version of the page so they point at each other, and English for
 * everyone else.
 */
export function languagesOf(page: PageKey): Record<string, string> {
  const out: Record<string, string> = {};
  for (const l of LOCALES) for (const code of LOCALE_INFO[l].hreflang) out[code] = SITE_URL + pagePath(l, page);
  out["x-default"] = SITE_URL + pagePath("en", page);
  return out;
}

export type Route = { locale: Locale; page: PageKey; path: string };

/** Every page of the site, in every language. */
export const ROUTES: readonly Route[] = LOCALES.flatMap((locale) => PAGES.map((page) => ({ locale, page, path: pagePath(locale, page) })));
