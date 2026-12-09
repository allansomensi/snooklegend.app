import NextLink from "next/link";
import type { ComponentProps } from "react";
import { portalHref } from "@/admin/lib/portal";

/** Next.js's link, to a portal page named as the code names it (`/admin/…`, see portal.ts). */
export default function Link({ href, ...rest }: ComponentProps<typeof NextLink>) {
  return <NextLink href={typeof href === "string" ? portalHref(href) : href} {...rest} />;
}
