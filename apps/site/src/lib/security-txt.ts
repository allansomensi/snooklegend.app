// /.well-known/security.txt (RFC 9116): where to report a vulnerability in the
// game, its server or this site. Made at build time, like robots.txt.

import { contactHref, legalInfo } from "./legal";
import { GITHUB_URL, SITE_URL } from "./site";

export const SECURITY_TXT_PATH = "/.well-known/security.txt";

/** GitHub's private vulnerability reporting (the repository's Settings → Security must allow it). */
export const ADVISORY_URL = `${GITHUB_URL}/security/advisories/new`;

/**
 * How long the file is valid after a build: RFC 9116 asks for less than a
 * year. The site is built again after every release of the game and every
 * push, which moves the date on.
 */
export const SECURITY_TXT_DAYS = 300;

/**
 * The file's text. `contact` is the legal contact (`LEGAL_CONTACT`): listed
 * first when it is an e-mail or web address (the public issues, its fallback,
 * are no place for a vulnerability), then GitHub's private reports.
 */
export function securityTxt(contact: string, now: Date): string {
  const contacts = [contactHref(contact), ADVISORY_URL].filter(
    (c, i, all): c is string => c !== null && !c.startsWith(`${GITHUB_URL}/issues`) && all.indexOf(c) === i,
  );
  const expires = new Date(now.getTime() + SECURITY_TXT_DAYS * 86_400_000);
  expires.setUTCHours(0, 0, 0, 0);
  return [
    "# Snook Legend: the game, its server (api.snooklegend.app), this site and the staff portal.",
    "# Please report vulnerabilities privately, never in a public issue.",
    ...contacts.map((c) => `Contact: ${c}`),
    `Expires: ${expires.toISOString().replace(".000Z", "Z")}`,
    "Preferred-Languages: en, pt, es",
    `Canonical: ${SITE_URL}${SECURITY_TXT_PATH}`,
    "",
  ].join("\n");
}

/** The file as built: the legal contact from the build's secrets, valid from now. */
export const builtSecurityTxt = () => securityTxt(legalInfo().contact, new Date());
