"use client";

import {
  Ban, CalendarDays, Coins, Download, Flag, Gavel, Gift, Info, Key, Lock, Mail, Megaphone, MessageSquare, MicOff, Pencil, Percent, Pin, PinOff, RefreshCw,
  Scale, Shield, ShieldOff, SlidersHorizontal, Square, Star, StickyNote, Timer, Trash2, Trophy, TriangleAlert, Undo2, UserX, LogOut, WholeWord, Wrench, type LucideIcon,
} from "lucide-react";
import { msg } from "@/admin/i18n";
import type { AuditEntry } from "@/admin/lib/types";
import { useLocale } from "./providers/locale";
import { TimeAgo } from "./ui/bits";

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
  // 0.12: the inbox and moderation.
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
  // 0.12: operations and the economy.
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
  // 0.12: the modes.
  "doubles-void": ["danger", Undo2, msg("Doubles game annulled")],
  "time-attack-remove": ["danger", Timer, msg("Time taken off the ranking")],
  // A staff member's own sign-in security (the target is that member).
  "recovery-codes": ["", Key, msg("New recovery codes")],
  "device-signed-out": ["", LogOut, msg("Device signed out")],
  "signed-out-everywhere": ["", LogOut, msg("Portal sessions ended")],
  "two-step-reset": ["warning", ShieldOff, msg("Two-step verification turned off")],
};

/** An action's look and name, when the portal knows it (own keys only:
 * an unknown action, "constructor" too, gets the plain look). */
const known = (action: string) => (Object.hasOwn(AUDIT, action) ? AUDIT[action] : undefined);
export const isKnownAction = (action: string) => !!known(action);

export const auditLook = (action: string): [string, LucideIcon] => {
  const a = known(action);
  return a ? [a[0], a[1]] : ["", Info];
};

/** The actions whose target is a player (the others name an event, a
 * report, a payment, a place…, shown as plain text). */
export const PLAYER_ACTIONS = new Set(["ban", "unban", "mute", "unmute", "kick", "warn", "note", "logout-all", "role", "password-reset", "coins", "item",
  "vip", "revoke", "rename", "clear-status", "remove-seek", "chat-delete", "message", "rating", "gift", "match-void", "match-end", "doubles-void", "time-attack-remove",
  "recovery-codes", "device-signed-out", "signed-out-everywhere", "two-step-reset"]);

/** The actions in groups, for the log's filter. */
export const AUDIT_GROUPS: [string, string[]][] = [
  [msg("Players"), ["ban", "unban", "mute", "unmute", "kick", "warn", "note", "note-remove", "logout-all", "role", "password-reset", "rename", "clear-status", "message", "rating"]],
  [msg("Reports, chat and lounge"), ["report", "chat-delete", "chat-pin", "chat-unpin", "clear-chat", "announce", "motd", "pin", "unpin", "remove-seek", "banned-word", "banned-word-remove"]],
  [msg("Economy"), ["coins", "item", "vip", "revoke", "gift", "gift-batch", "payment", "msstore-retry", "promotion", "promotion-edit", "promotion-cancel", "auction", "auction-cancel"]],
  [msg("Games and events"), ["match-void", "match-end", "doubles-void", "time-attack-remove", "tournament-cancel", "event", "event-cancel"]],
  [msg("Server and portal"), ["setting", "setting-reset", "maintenance", "maintenance-cancel", "export", "login", "recovery-codes", "device-signed-out",
    "signed-out-everywhere", "two-step-reset"]],
];

/** "Today", "Yesterday" or the date of a moment (the viewer's own day). */
export function useDayLabel() {
  const { t, fmtDateOnly } = useLocale();
  return (at: number) => {
    const day = new Date(at * 1000).toDateString();
    const now = new Date();
    if (day === now.toDateString()) return t("Today");
    // The calendar's day before (a day of 23 or 25 hours too).
    now.setDate(now.getDate() - 1);
    if (day === now.toDateString()) return t("Yesterday");
    return fmtDateOnly(at);
  };
}

const PLACES: Record<string, string> = { lounge: msg("the lounge"), board: msg("the board"), batch: msg("many players") };
/** A banned word's list is named by its language code ("*": every language). */
const WORD_LISTS: Record<string, string> = { pt: msg("Portuguese"), en: msg("English"), es: msg("Spanish"), "*": msg("Every language") };
const own = (table: Record<string, string>, k: string) => (Object.hasOwn(table, k) ? table[k] : undefined);

export function useAuditWords() {
  const { t } = useLocale();
  return {
    auditLabel: (a: string) => t(known(a)?.[2] || a),
    auditTarget: (e: AuditEntry) => {
      const name = e.action.startsWith("banned-word") ? own(WORD_LISTS, e.target) : own(PLACES, e.target);
      return name ? t(name) : e.target;
    },
  };
}

/** A staff action in a short list (the dashboard). */
export function AuditMini({ e }: { e: AuditEntry }) {
  const { auditLabel, auditTarget } = useAuditWords();
  const [tone, Icon] = auditLook(e.action);
  const login = e.action === "login";
  return (
    <div className="mi">
      <span className={"tl-dot " + tone}>
        <Icon className="icon" aria-hidden />
      </span>
      <div className="mi-main">
        <span>
          <b>{e.staff}</b> · {auditLabel(e.action)}
          {e.target && !login ? " · " : null}
          {!login ? auditTarget(e) : null}
        </span>
        {e.details && !login ? <span className="mi-sub ellipsis">{e.details}</span> : null}
      </div>
      <span className="mi-side">
        <TimeAgo at={e.at} />
      </span>
    </div>
  );
}
