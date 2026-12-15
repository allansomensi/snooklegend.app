// The shop's items in words: categories, rarities, how an item is had and
// how a player got it; and the catalogue, kept a while.
import { msg } from "./i18n/index.ts";
import { locale } from "./locale.svelte.ts";
import { apiQuery } from "./query.svelte.ts";
import type { CatalogItem, Economy, ItemOrigin, Rarity } from "./types.ts";

/** The shop's categories, in words. */
export const CATEGORY: Record<string, string> = {
  cloth: msg("Cloth"), cue: msg("Cue"), chalk: msg("Chalk"), balls: msg("Balls"), frame: msg("Frame"), name: msg("Name colour"),
  effect: msg("Win effect"), table: msg("Table"), hall: msg("Hall"), avatar: msg("Picture"), reaction: msg("Reaction"),
};

export const RARITIES: Rarity[] = ["common", "rare", "epic", "legendary"];

export const RARITY: Record<Rarity, string> = {
  common: msg("Common"), rare: msg("Rare"), epic: msg("Epic"), legendary: msg("Legendary"),
};

/** How an item is had in the shop (the catalogue's `how`): its words and tone. */
export const HOW: Record<string, [string, string]> = {
  coins: [msg("Coins"), "accent"],
  free: [msg("Free"), ""],
  achievement: [msg("Achievement"), "info"],
  vip: [msg("VIP"), "warning"],
  pack: [msg("Welcome pack"), "success"],
  earned: [msg("Only won"), "danger"],
};

/** The ways a player gets an item (a collection's `origin.how`). */
export const ORIGIN_KIND: Record<string, string> = {
  bought: msg("Bought"), gift: msg("A present"), staff: msg("From the staff"), tournament: msg("A tournament"), achievement: msg("An achievement"),
  auction: msg("An auction"), vip_month: msg("VIP's item of the month"), event: msg("An event"), season: msg("A season"),
  welcome_pack: msg("The welcome pack"), unknown: msg("Not known"),
};

const own = (table: Record<string, string>, k: string) => (Object.hasOwn(table, k) ? table[k] : undefined);

export const originKind = (how: string) => locale.t(own(ORIGIN_KIND, how) ?? how);
export const categoryName = (c?: string | null) => (c ? locale.t(own(CATEGORY, c) ?? c) : "—");
export const rarityName = (r?: string | null) => (r && Object.hasOwn(RARITY, r) ? locale.t(RARITY[r as Rarity]) : "");
export const howName = (how?: string) => {
  const words = how && Object.hasOwn(HOW, how) ? HOW[how]?.[0] : undefined;
  return words ? locale.t(words) : "";
};

/** How a player got an item, in a line. */
export function originText(o: ItemOrigin): string {
  const { t, tf, fmtNum } = locale;
  switch (o.how) {
    case "bought": return o.price ? tf("Bought for {n} coins", { n: fmtNum(o.price) }) : t("Bought");
    case "gift": return o.from ? tf("A present from {name}", { name: o.from }) : t("A present");
    case "staff": return o.reason ? tf("From the staff: {reason}", { reason: o.reason }) : t("From the staff");
    case "tournament":
      return o.place === 1 ? tf("Champion of {name}", { name: o.name || "?" }) : tf("Place {n} in {name}", { n: o.place ?? "?", name: o.name || "?" });
    case "achievement": return tf("Achievement {code}", { code: o.code || "?" });
    case "auction": return o.price ? tf("Won at auction for {n} coins", { n: fmtNum(o.price) }) : t("Won at auction");
    case "vip_month": return tf("VIP's item of {month}", { month: o.month || "?" });
    case "event": return tf("Prize of the event {name}", { name: o.name || "?" });
    case "season": return tf("Prize of {name}", { name: o.name || "?" });
    case "welcome_pack": return t("The welcome pack");
    default: return t("From before origins were kept");
  }
}

/** The shop's catalogue (with each item's rarity), kept a while. */
export const catalogQuery = () => apiQuery<Economy>(() => "/economy", () => ({ staleTime: 5 * 60_000 }));

/** An item in a picker. */
export interface PickItem {
  code: string;
  name: string;
  category?: string | null;
  rarity?: Rarity | null;
  price?: number | null;
  how?: string;
}

export const fromCatalog = (i: CatalogItem): PickItem => ({ code: i.code, name: i.name, category: i.category, rarity: i.rarity, price: i.coins, how: i.how });
