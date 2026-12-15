// The game server's address, read once when the portal is built
// (PUBLIC_API_URL): src/env.ts and vite.config.ts (for the Content Security
// Policy) both use this, so they can't disagree.

/** The game server, when PUBLIC_API_URL is not set. */
export const DEFAULT_API_URL = "https://api.snooklegend.app";

/** An http(s) origin, as a Content Security Policy source names one. */
export type ApiOrigin = `http${"" | "s"}://${string}.${string}` | `http${"" | "s"}://localhost${"" | `:${number}`}`;

/** PUBLIC_API_URL as an origin with no trailing slash; an address that is
 * not http(s) stops the build. */
export function parseApiUrl(value: string | undefined): ApiOrigin {
  const raw = (value ?? "").trim() || DEFAULT_API_URL;
  const url = new URL(raw);
  if (url.protocol !== "https:" && url.protocol !== "http:") throw new Error(`PUBLIC_API_URL must be an http(s) address, not ${raw}`);
  return url.origin as ApiOrigin;
}
