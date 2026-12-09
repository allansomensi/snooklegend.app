"use client";

/**
 * `next/navigation` for the portal: its pages are named `/admin/…` in the
 * code, whatever address they have (see portal.ts). The router takes those
 * names, and the path reads as one of them.
 */
import { usePathname as useNextPathname, useRouter as useNextRouter } from "next/navigation";
import { useMemo } from "react";
import { portalHref, portalPath } from "./portal";

export { useSearchParams } from "next/navigation";

/** The page's path, as the code names it (`/admin/players/ana`). */
export function usePathname(): string {
  return portalPath(useNextPathname());
}

/** Next.js's router, taking the portal's paths as the code names them. */
export function useRouter(): ReturnType<typeof useNextRouter> {
  const router = useNextRouter();
  return useMemo(
    () => ({
      ...router,
      push: (href, options) => router.push(portalHref(href), options),
      replace: (href, options) => router.replace(portalHref(href), options),
      prefetch: (href, options) => router.prefetch(portalHref(href), options),
    }),
    [router],
  );
}
