// A notification's parts in words (the inbox, the preview of what a player
// will be told).
import { msg } from "./i18n/index.ts";
import { locale } from "./locale.svelte.ts";
import type { InboxAction } from "./types.ts";

/** The inbox's filters, in words. */
export const CATEGORIES: Record<string, string> = {
  staff: msg("From the staff"), punishment: msg("Sanctions"), gift: msg("Presents"), tournament: msg("Tournaments"),
  achievement: msg("Achievements"), game: msg("The game"),
};

/** The button a notification carries, in words (null: none). */
export function actionWords(a?: InboxAction | null): string | null {
  const { t, tf } = locale;
  if (!a || a.to === "none") return null;
  switch (a.to) {
    // A doubles game's id comes made negative.
    case "replay": return a.match_id !== undefined && a.match_id !== null && a.match_id < 0
      ? tf("Watch doubles game #{id}", { id: -a.match_id })
      : tf("Watch game #{id}", { id: a.match_id ?? "?" });
    case "equip": return tf("Equip now ({item})", { item: a.code || "?" });
    case "collection": return tf("The collection ({item})", { item: a.code || "?" });
    case "tournament": return t("Join the tournament");
    case "profile": return tf("{name}'s profile", { name: a.username || "?" });
    case "shop": return a.code ? tf("The shop ({item})", { item: a.code }) : t("The shop");
    case "auctions": return t("The auctions");
    case "vip": return "VIP";
    default: return a.to;
  }
}
