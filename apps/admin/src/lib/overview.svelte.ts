import { apiQuery } from "./query.svelte.ts";
import type { Overview } from "./types.ts";

/** Who is online and the open reports, for the bars: every minute (the
 * dashboard asks for the same, so the two share one request). */
export const overviewQuery = () => apiQuery<Overview>(() => "/overview", () => ({ refetchInterval: 60_000 }));
