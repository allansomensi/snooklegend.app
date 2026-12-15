// The staff's actions as the audit log names them: a colour, an icon and
// words for each (the dashboard, the log, a player's history).
import {
  Ban, CalendarDays, Coins, Download, Flag, Gavel, Gift, Info, Key, Lock, LogOut, Mail, Megaphone, MessageSquare, MicOff, Pencil, Percent, Pin, PinOff,
  RefreshCw, Scale, Shield, ShieldOff, SlidersHorizontal, Square, Star, StickyNote, Timer, Trash2, TriangleAlert, Trophy, Undo2, UserX, WholeWord, Wrench,
  type LucideIcon,
} from "@lucide/svelte";
import { msg } from "./i18n/index.ts";
import { locale } from "./locale.svelte.ts";
import type { AuditEntry } from "./types.ts";

/** Each staff action: its colour, icon and name. */
export const AUDIT: Record<string, [string, LucideIcon, string]> = {
  ban: ["danger", Ban, msg("Banned")],
  unban: ["success", Undo2, msg("Ban lifted")],
  mute: ["warning", MicOff, msg("Muted")],
  unmute: ["success", Undo2, msg("Unmuted")],
  kick: ["warning", UserX, msg("Disconnected")],
  warn: ["warning", TriangleAlert, msg("Warned")],
  note: ["info", StickyNote, msg("Staff note")],
  "note-remove": ["", Trash2, msg("Note removed")],
  "logout-all": ["", LogOut, msg("Signed out everywhere")],
  role: ["info", Shield, msg("Role changed")],
  "password-reset": ["warning", Key, msg("Password set")],
  coins: ["success", Coins, msg("Coins")],
  item: ["success", Gift, msg("Item given")],
  vip: ["success", Star, msg("VIP given")],
  revoke: ["danger", Gift, msg("Item taken back")],
  rename: ["info", Pencil, msg("Renamed")],
  "clear-status": ["", Trash2, msg("Status cleared")],
  report: ["info", Flag, msg("Report answered")],
  announce: ["info", Megaphone, msg("Announcement")],
  "clear-chat": ["danger", MessageSquare, msg("Chat cleared")],
  "chat-delete": ["warning", MessageSquare, msg("Chat line deleted")],
  motd: ["info", Megaphone, msg("Welcome message")],
  pin: ["info", Pin, msg("Note pinned")],
  unpin: ["", Pin, msg("Note taken down")],
  "remove-seek": ["", Trash2, msg("Board note removed")],
  payment: ["", Coins, msg("Payment marked")],
  "msstore-retry": ["", RefreshCw, msg("Store purchase sent again")],
  login: ["", Lock, msg("Signed in to the portal")],
  "tournament-cancel": ["danger", Trophy, msg("Tournament called off")],
  event: ["success", CalendarDays, msg("Event scheduled")],
  "event-cancel": ["danger", CalendarDays, msg("Event called off")],
  message: ["info", Mail, msg("Message sent")],
  rating: ["warning", Scale, msg("Rating adjusted")],
  gift: ["success", Gift, msg("Present given")],
  "gift-batch": ["success", Gift, msg("Presents to many")],
  "match-void": ["danger", Undo2, msg("Game annulled")],
  "match-end": ["danger", Square, msg("Live game ended")],
  "banned-word": ["warning", WholeWord, msg("Banned word added")],
  "banned-word-remove": ["", WholeWord, msg("Banned word removed")],
  "chat-pin": ["info", Pin, msg("Chat line pinned")],
  "chat-unpin": ["", PinOff, msg("Chat line unpinned")],
  setting: ["warning", SlidersHorizontal, msg("Setting changed")],
  "setting-reset": ["", SlidersHorizontal, msg("Setting reset")],
  promotion: ["success", Percent, msg("Promotion scheduled")],
  "promotion-edit": ["info", Percent, msg("Promotion changed")],
  "promotion-cancel": ["danger", Percent, msg("Promotion called off")],
  maintenance: ["warning", Wrench, msg("Maintenance scheduled")],
  "maintenance-cancel": ["", Wrench, msg("Maintenance called off")],
  auction: ["success", Gavel, msg("Auction opened")],
  "auction-cancel": ["danger", Gavel, msg("Auction called off")],
  export: ["", Download, msg("Data exported")],
  "doubles-void": ["danger", Undo2, msg("Doubles game annulled")],
  "time-attack-remove": ["danger", Timer, msg("Time taken off the ranking")],
  // A staff member's own sign-in security (the target is that member).
  "recovery-codes": ["", Key, msg("New recovery codes")],
  "device-signed-out": ["", LogOut, msg("Device signed out")],
  "signed-out-everywhere": ["", LogOut, msg("Portal sessions ended")],
  "two-step-reset": ["warning", ShieldOff, msg("Two-step verification turned off")],
};

/** An action's look and name, when the portal knows it (own keys only: an
 * unknown action, "constructor" too, gets the plain look). */
const known = (action: string) => (Object.hasOwn(AUDIT, action) ? AUDIT[action] : undefined);
export const isKnownAction = (action: string) => !!known(action);

export const auditLook = (action: string): [string, LucideIcon] => {
  const a = known(action);
  return a ? [a[0], a[1]] : ["", Info];
};

/** The actions whose target is a player (the others name an event, a
 * report, a payment, a place…, shown as plain text). */
export const PLAYER_ACTIONS = new Set([
  "ban", "unban", "mute", "unmute", "kick", "warn", "note", "logout-all", "role", "password-reset", "coins", "item", "vip", "revoke", "rename",
  "clear-status", "remove-seek", "chat-delete", "message", "rating", "gift", "match-void", "match-end", "doubles-void", "time-attack-remove",
  "recovery-codes", "device-signed-out", "signed-out-everywhere", "two-step-reset",
]);

/** The actions in groups, for the log's filter. */
export const AUDIT_GROUPS: [string, string[]][] = [
  [msg("Players"), ["ban", "unban", "mute", "unmute", "kick", "warn", "note", "note-remove", "logout-all", "role", "password-reset", "rename", "clear-status", "message", "rating"]],
  [msg("Reports, chat and lounge"), ["report", "chat-delete", "chat-pin", "chat-unpin", "clear-chat", "announce", "motd", "pin", "unpin", "remove-seek", "banned-word", "banned-word-remove"]],
  [msg("Economy"), ["coins", "item", "vip", "revoke", "gift", "gift-batch", "payment", "msstore-retry", "promotion", "promotion-edit", "promotion-cancel", "auction", "auction-cancel"]],
  [msg("Games and events"), ["match-void", "match-end", "doubles-void", "time-attack-remove", "tournament-cancel", "event", "event-cancel"]],
  [msg("Server and portal"), ["setting", "setting-reset", "maintenance", "maintenance-cancel", "export", "login", "recovery-codes", "device-signed-out", "signed-out-everywhere", "two-step-reset"]],
];

/** "Today", "Yesterday" or the date of a moment (the viewer's own day). */
export function dayLabel(at: number): string {
  const day = new Date(at * 1000).toDateString();
  const now = new Date();
  if (day === now.toDateString()) return locale.t("Today");
  // The calendar's day before (a day of 23 or 25 hours too).
  now.setDate(now.getDate() - 1);
  if (day === now.toDateString()) return locale.t("Yesterday");
  return locale.fmtDateOnly(at);
}

const PLACES: Record<string, string> = { lounge: msg("the lounge"), board: msg("the board"), batch: msg("many players") };
/** A banned word's list is named by its language code ("*": every language). */
const WORD_LISTS: Record<string, string> = { pt: msg("Portuguese"), en: msg("English"), es: msg("Spanish"), "*": msg("Every language") };
const own = (table: Record<string, string>, k: string) => (Object.hasOwn(table, k) ? table[k] : undefined);

/** An action's name in the language chosen. */
export const auditLabel = (action: string) => locale.t(known(action)?.[2] ?? action);

/** What an action was done to, in words (a player's name stays as it is). */
export function auditTarget(e: AuditEntry): string {
  const name = e.action.startsWith("banned-word") ? own(WORD_LISTS, e.target) : own(PLACES, e.target);
  return name ? locale.t(name) : e.target;
}
