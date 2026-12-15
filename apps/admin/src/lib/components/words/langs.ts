// The banned words' lists, one per language.
import { msg } from "#lib/i18n/index.ts";
import { locale } from "#lib/locale.svelte.ts";

/** The languages of the starting list, and "every language". */
export const LANGS: [string, string][] = [["pt", msg("Portuguese")], ["en", msg("English")], ["es", msg("Spanish")], ["*", msg("Every language")]];

/** A list's name: its language in words, or the code of one the portal doesn't name. */
export function langName(code: string): string {
  const known = LANGS.find(([c]) => c === code);
  return known ? locale.t(known[1]) : code;
}
