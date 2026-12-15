// A promotion in words: what it does and what it covers.
import { locale } from "#lib/locale.svelte.ts";
import type { Promotion } from "#lib/types.ts";

/** What a promotion covers, in words: "1 category · 3 items". */
export function coverage(p: Pick<Promotion, "codes" | "categories">): string {
  const { tn } = locale;
  return [
    p.categories.length ? tn(p.categories.length, "{n} whole category", "{n} whole categories") : null,
    p.codes.length ? tn(p.codes.length, "{n} item", "{n} items") : null,
  ]
    .filter(Boolean)
    .join(" · ");
}

/** What a promotion does, in a line. */
export function promotionWhat(p: Pick<Promotion, "kind" | "percent">): string {
  const { t, tf } = locale;
  return p.kind === "discount" ? tf("{n}% off", { n: p.percent }) : t("Shown first, highlighted");
}

/** What a promotion does and covers, in a line. */
export const promotionLine = (p: Promotion) => [promotionWhat(p), coverage(p)].filter(Boolean).join(" · ");
