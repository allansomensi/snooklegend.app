// What the account pages' forms do in the browser: they call the game
// server's account API (`/api/account/…`, crates/server/src/recovery.rs in
// the game's repository), which answers only this site's origin. The token
// of an e-mailed link travels after `#` (never sent to any server by the
// browser), is read once and taken out of the address bar.

import { PUBLIC_API_URL } from "astro:env/client";
import type { Dict } from "../i18n";

export type ErrorCode = keyof Dict["account"]["errors"];

const KNOWN: readonly ErrorCode[] = ["weak_password", "common_password", "invalid_token", "rate_limited", "unavailable", "bad_request"];

/** The game server, without a slash at the end. */
const API = PUBLIC_API_URL.replace(/\/+$/, "");

/** The token read from the address, kept for this page (the address no longer has it). */
let lastToken: string | null = null;

/** The token in the address (`#token=<64 hex digits>`), taken out of it. */
export function takeToken(): string | null {
  const m = /(?:^#|&)token=([0-9a-f]{64})(?:&|$)/.exec(window.location.hash);
  if (m?.[1]) {
    window.history.replaceState(null, "", window.location.pathname + window.location.search);
    lastToken = m[1];
  }
  return lastToken;
}

/** Follows the token in the address: a link opened in a tab already on the page changes only the `#…`. */
export function watchToken(changed: (token: string | null) => void): () => void {
  const update = () => changed(takeToken());
  update();
  window.addEventListener("hashchange", update);
  return () => window.removeEventListener("hashchange", update);
}

export type Answer = { ok: true; data: Record<string, unknown> } | { ok: false; code: ErrorCode };

/** A request to the account API: the answer, or an error code. */
export async function post(path: "forgot" | "reset" | "confirm-email", body: unknown): Promise<Answer> {
  let res: Response;
  try {
    res = await fetch(`${API}/api/account/${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      cache: "no-store",
      credentials: "omit",
    });
  } catch {
    return { ok: false, code: "network" };
  }
  let data: Record<string, unknown> = {};
  try {
    data = (await res.json()) as Record<string, unknown>;
  } catch {
    // No body.
  }
  if (res.ok) return { ok: true, data };
  const code = KNOWN.find((c) => c === data["code"]) ?? (res.status === 429 ? "rate_limited" : "unavailable");
  return { ok: false, code };
}

/** A link's token is used once: the same request, however often asked. */
const confirming = new Map<string, Promise<Answer>>();

export function confirmEmail(token: string): Promise<Answer> {
  let pending = confirming.get(token);
  if (!pending) {
    pending = post("confirm-email", { token });
    confirming.set(token, pending);
  }
  return pending;
}

/** A field's look, and its label's. */
export const INPUT =
  "w-full rounded-xl bg-ink-950/70 px-4 py-3 text-[17px] text-cream ring-1 ring-white/[0.1] outline-none transition focus:ring-2 focus:ring-gold-400/70";
export const LABEL = "text-[13px] font-semibold text-mist";
