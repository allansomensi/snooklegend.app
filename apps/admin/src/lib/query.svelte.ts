// The staff API's data in the pages: fetched once per path, shared by every
// component that shows it, refreshed where a page asks for it (and never
// while nobody is at the portal: idle.ts).
import { createQuery, QueryClient, useQueryClient, type CreateQueryOptions } from "@tanstack/svelte-query";
import { api, ApiError } from "./api.ts";

export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        // The pages refresh by themselves where it matters (Live, the chat…).
        staleTime: 5000,
        refetchOnWindowFocus: false,
        refetchIntervalInBackground: false,
        // A request the server refused (4xx) isn't tried again; one that
        // failed otherwise, once.
        retry: (n, e) => !(e instanceof ApiError && e.status >= 400 && e.status < 500) && n < 1,
        // Every change of a query reaches the page. By default a query tells
        // only of the fields the page read the last time it was drawn, so a
        // page that reads a query only once another has its data (the
        // dashboard, waiting for four) missed the data that came first and
        // stayed on its skeleton until the next refresh. Svelte redraws only
        // what changed, so telling of every change costs next to nothing.
        notifyOnChangeProps: "all",
      },
    },
  });
}

export type ApiQueryOptions<T> = Omit<CreateQueryOptions<T, Error, T, [string]>, "queryKey" | "queryFn">;

/**
 * Data from the staff API, kept under its path. The options are a function,
 * so a path made of the page's state follows it:
 *
 *     const report = apiQuery<ReportsPage>(() => "/reports?status=" + status, () => ({ refetchInterval: 30_000 }));
 */
export function apiQuery<T>(path: () => string, options: () => ApiQueryOptions<T> = () => ({})) {
  return createQuery<T, Error, T, [string]>(() => {
    const p = path();
    return { ...options(), queryKey: [p], queryFn: ({ signal }) => api<T>(p, { signal }) };
  });
}

/** Reloads what the page shows (after an action): every query on screen
 * fetches again, the others when they are next shown. Call it while the
 * component is set up (it reads the query client from the context). */
export function useRefresh(): () => Promise<void> {
  const client = useQueryClient();
  return () => client.invalidateQueries();
}
