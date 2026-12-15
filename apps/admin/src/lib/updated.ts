import type { CreateQueryResult } from "@tanstack/svelte-query";

/** When the data on screen was fetched (the latest of the queries). */
export const updatedAt = (...qs: CreateQueryResult<unknown>[]) => Math.max(...qs.map((q) => q.dataUpdatedAt));
