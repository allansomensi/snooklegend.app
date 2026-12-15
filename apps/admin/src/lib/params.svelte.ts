// The page's filters live in its address (?status=open&page=2): a page
// shown again, a link sent, the back button all bring the same view.
import { goto } from "$app/navigation";
import { page } from "$app/state";
import { withParams } from "./nav.ts";

/** A value of the page's address (`?status=open` → "open"). */
export const param = (key: string, fallback = ""): string => page.url.searchParams.get(key) ?? fallback;

/** Changes part of the page's address, without adding to the history nor
 * moving the page. "", null and undefined take a key away. */
export function setParams(changes: Record<string, string | number | null | undefined>): Promise<void> {
  const s = withParams(page.url.search, changes);
  return goto(page.url.pathname + (s ? "?" + s : "") + page.url.hash, { replace: true, reset: false });
}

/**
 * A text field whose value goes to the address a moment after typing stops
 * (and back to the first page of the list). Make it while the component is
 * set up:
 *
 *     const search = new DebouncedParam("q");
 *     <input value={search.value} oninput={(e) => search.set(e.currentTarget.value)} />
 */
export class DebouncedParam {
  value = $state("");
  // What this field last put in the address: a change to anything else came
  // from elsewhere (the command palette, a link, the back button), and the
  // field follows it; its own change, arriving while the user goes on
  // typing, never takes their newest letters away.
  #mine = "";
  #seen = "";
  #timer: ReturnType<typeof setTimeout> | undefined;
  readonly #key: string;
  readonly #ms: number;

  constructor(key: string, ms = 300) {
    this.#key = key;
    this.#ms = ms;
    this.value = this.#mine = this.#seen = param(key);
    $effect(() => {
      const url = param(key);
      if (url === this.#seen) return;
      this.#seen = url;
      if (url !== this.#mine) {
        // Whatever the user was typing is dropped with it ("Clear the filters").
        clearTimeout(this.#timer);
        this.#mine = url;
        this.value = url;
      }
    });
    $effect(() => () => clearTimeout(this.#timer));
  }

  set = (v: string) => {
    this.value = v;
    clearTimeout(this.#timer);
    this.#timer = setTimeout(() => {
      this.#mine = v.trim();
      void setParams({ [this.#key]: v.trim(), page: null });
    }, this.#ms);
  };
}

/** A value that follows `get()` once it stopped changing for `ms`. Make it
 * while the component is set up; read `.current`. */
export function debounced<T>(get: () => T, ms: number): { readonly current: T } {
  let value = $state(get());
  $effect(() => {
    const next = get();
    const h = setTimeout(() => (value = next), ms);
    return () => clearTimeout(h);
  });
  return {
    get current() {
      return value;
    },
  };
}

/** A phone's width: the portal's bar at the bottom, tables as cards (app.css). */
export const PHONE = "(max-width: 640px)";
