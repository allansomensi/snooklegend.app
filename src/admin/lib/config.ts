/**
 * The game server's address (its staff API is under `/admin/api`):
 * NEXT_PUBLIC_API_URL, or a local server's while developing and testing.
 * A production build made without it has no server to talk to, and says so
 * rather than send a password to whatever listens on the visitor's machine.
 */
export function apiBase(): string {
  const raw = (process.env.NEXT_PUBLIC_API_URL || "").trim() || (process.env.NODE_ENV === "production" ? "" : "http://localhost:7878");
  if (!raw) throw new Error("NEXT_PUBLIC_API_URL is not set: there is no game server to talk to");
  return raw.replace(/\/+$/, "");
}

/** The game server's origin, for the Content Security Policy. */
export function apiOrigin(): string {
  try {
    return new URL(apiBase()).origin;
  } catch {
    return "'none'";
  }
}
