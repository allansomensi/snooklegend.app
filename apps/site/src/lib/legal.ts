// The privacy policy and the terms of use (src/content/legal, Portuguese is
// the reference text), filled in with who provides the game.

import { LEGAL_ADDRESS, LEGAL_CONTACT, LEGAL_CONTROLLER, LEGAL_DOCUMENT } from "astro:env/server";
import { LOCALE_INFO, type Locale } from "../i18n";
import { GITHUB_URL, ISSUES_URL, type LegalDoc } from "./site";

/** When each text last changed (shown at its top): change it with the text. */
export const LEGAL_UPDATED: Record<LegalDoc, string> = {
  privacy: "2026-12-15",
  terms: "2026-11-26",
};

const TEXTS = import.meta.glob<string>("../content/legal/*.html", { query: "?raw", import: "default", eager: true });

/**
 * Who provides the game, as the pages name them, from the build's
 * environment, so no personal data is kept in the repository:
 *
 * | Variable           | What                                                          |
 * |--------------------|---------------------------------------------------------------|
 * | `LEGAL_CONTROLLER` | the person or company who provides the game and controls data |
 * | `LEGAL_DOCUMENT`   | their CPF or CNPJ (left out when empty)                       |
 * | `LEGAL_ADDRESS`    | their address (left out when empty)                           |
 * | `LEGAL_CONTACT`    | e-mail or web address for support, refunds and privacy        |
 *
 * Brazilian law on online sales (Decreto 7.962/2013, art. 2) asks a seller to
 * show their name, CPF or CNPJ, address and an electronic contact: set them
 * all while the game sells anything.
 */
export function legalInfo() {
  return {
    game: "Snook Legend",
    controller: LEGAL_CONTROLLER?.trim() || "Allan Somensi",
    document: LEGAL_DOCUMENT?.trim() || "",
    address: LEGAL_ADDRESS?.trim() || "",
    contact: LEGAL_CONTACT?.trim() || ISSUES_URL,
  };
}

function escape(s: string): string {
  return s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

/** A contact's link: `mailto:` for an e-mail address, the address itself for a web one, none otherwise. */
export function contactHref(contact: string): string | null {
  const c = contact.trim();
  if (c.includes("@") && !c.includes("://") && !/\s/.test(c)) return `mailto:${c}`;
  if (/^https?:\/\//.test(c)) return c;
  return null;
}

/** A contact as HTML: a link when it can be one. */
function link(contact: string): string {
  const href = contactHref(contact);
  return href ? `<a href="${escape(href)}">${escape(contact.trim())}</a>` : escape(contact.trim());
}

/** Leaves out what lies between `<!--?KEY-->` and `<!--/KEY-->` when KEY is empty. */
function optionalBlocks(html: string, values: Record<string, string>): string {
  return html.replace(/<!--\?(\w+)-->([\s\S]*?)<!--\/\1-->/g, (_, key: string, inner: string) => (values[key]?.trim() ? inner : ""));
}

/** The text of `doc` in `locale`, filled in (HTML, for the page's article). */
export function legalHtml(doc: LegalDoc, locale: Locale): string {
  const source = TEXTS[`../content/legal/${doc}.${locale}.html`];
  if (source === undefined) throw new Error(`No ${doc} text in ${locale}`);
  const info = legalInfo();
  const updated = new Intl.DateTimeFormat(LOCALE_INFO[locale].htmlLang, { dateStyle: "long", timeZone: "UTC" }).format(
    new Date(`${LEGAL_UPDATED[doc]}T12:00:00Z`),
  );
  const values: Record<string, string> = {
    GAME: escape(info.game),
    CONTROLLER: escape(info.controller),
    DOCUMENT: escape(info.document),
    ADDRESS: escape(info.address),
    CONTACT: link(info.contact),
    REPO: link(GITHUB_URL),
    UPDATED: escape(updated),
  };
  const html = optionalBlocks(source, { DOCUMENT: info.document, ADDRESS: info.address })
    // The note at the top of the file is for whoever edits it.
    .replace(/^<!--[\s\S]*?-->\s*/, "");
  return html.replace(/\{\{([A-Z]+)\}\}/g, (whole, key: string) => values[key] ?? whole);
}
