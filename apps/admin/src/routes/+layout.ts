import { loadLang } from "#lib/i18n/index.ts";
import { prefs } from "#lib/prefs.svelte.ts";

// The portal is drawn in the browser only: there is no server, and every
// page needs the staff member's session (in this tab's storage) anyway.
export const ssr = false;

/** The words of the language chosen, before the first page is drawn. */
export async function load() {
  await loadLang(prefs.lang);
}
