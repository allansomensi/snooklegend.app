// The analytics' words: where coins come from and go, the economy's
// health, how VIP members pay.
import { msg } from "#lib/i18n/index.ts";
import { categoryName } from "#lib/items.ts";
import { locale } from "#lib/locale.svelte.ts";
import { sinkParts } from "#lib/ops.ts";
import type { VipSource } from "#lib/types.ts";

/** Where coins come from. */
const SOURCES: Record<string, string> = {
  games: msg("Games"), daily_bonus: msg("Daily bonus"), daily_challenge: msg("Daily challenge"), missions: msg("Missions"),
  tournament_prizes: msg("Tournament prizes"), rewards: msg("Leagues and levels"), staff: msg("The staff"), purchases: msg("Bought with money"),
  refunds: msg("Refunds"), other: msg("Other"), "*": msg("The rest"),
};
/** Where coins go. */
const SINKS: Record<string, string> = {
  shop: msg("Shop"), gifts: msg("Presents"), tournament_fees: msg("Tournament fees"), auctions: msg("Auctions"), name_changes: msg("Username changes"),
  staff: msg("Taken by the staff"), payment_refunds: msg("Payments refunded"), other: msg("Other"), "*": msg("The rest"),
};
/** The economy's health: its name and what it means. */
const HEALTH: Record<string, [string, string]> = {
  healthy: [msg("Healthy"), msg("Coins made and spent are in balance (net under 3 % of the supply a week).")],
  watch: [msg("Under watch"), msg("More coins made than spent: 3 % to 7 % of the supply a week.")],
  inflating: [msg("Inflating"), msg("Far more coins made than spent: over 7 % of the supply a week. Prices lose their worth.")],
  deflating: [msg("Deflating"), msg("More coins spent than made: the supply shrinks over 2 % a week.")],
  unknown: [msg("Not known"), msg("No coins in wallets yet.")],
};
/** How a VIP member pays. */
const VIA: Record<VipSource, string> = { stripe: msg("Card (Stripe)"), microsoft_store: "Microsoft Store", gift: msg("A friend's present"), staff: msg("The staff") };

const own = <V>(table: Record<string, V>, k: string): V | undefined => (Object.hasOwn(table, k) ? table[k] : undefined);

/** Where coins come from, in words ("*": the rest). */
export const sourceName = (k: string) => locale.t(own(SOURCES, k) ?? k);

/** Where coins go, in words; the shop's with the category ("Shop: Cue"). */
export function sinkName(k: string): string {
  const [kind, cat] = sinkParts(k);
  const base = locale.t(own(SINKS, kind) ?? kind);
  return cat ? base + ": " + categoryName(cat) : base;
}

/** The economy's health: its name and, in a sentence, what it means. */
export function healthWords(h: string): [string, string] {
  const words = own(HEALTH, h);
  return words ? [locale.t(words[0]), locale.t(words[1])] : [h, ""];
}

/** How a VIP member pays, in words. */
export const viaName = (s: VipSource | string) => locale.t(own(VIA, s) ?? s);
