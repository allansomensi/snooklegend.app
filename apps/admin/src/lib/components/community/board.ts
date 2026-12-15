// The lounge's board in words: the kinds of note and the buttons a note
// may carry (a place of the game it opens).
import { msg } from "#lib/i18n/index.ts";
import type { BoardNote } from "#lib/types.ts";

export type NoteKind = BoardNote["kind"];

export const NOTE_KINDS: [NoteKind, string][] = [["notice", msg("Notice")], ["event", msg("Event")], ["rule", msg("Rule")]];
export const NOTE_BUTTONS: [string, string][] = [
  ["", msg("No button")], ["tournaments", msg("Tournaments")], ["shop", msg("Shop")], ["vip", msg("VIP")], ["missions", msg("Missions")],
];

/** A kind's or a button's name (in English: pass it through `t`). */
export const kindName = (k: string) => NOTE_KINDS.find(([v]) => v === k)?.[1] || k;
export const buttonName = (b: string) => NOTE_BUTTONS.find(([v]) => v === b)?.[1] || b;

export const KIND_TONE: Record<string, string> = { notice: "accent", event: "success", rule: "info" };
