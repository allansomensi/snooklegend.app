// A report's reason, as the game names it (in English), in the language
// chosen, with its tone and icon (so colour is never the only sign).
import { CircleHelp, Crosshair, MessageSquareWarning, Repeat2, UserX, type LucideIcon } from "@lucide/svelte";
import { msg } from "./i18n/index.ts";
import { locale } from "./locale.svelte.ts";

export const REPORT_REASONS: [string, string][] = [
  ["Harassment", msg("Harassment")],
  ["Cheating or abuse", msg("Cheating or abuse")],
  ["Offensive name", msg("Offensive name")],
  ["Spam", msg("Spam")],
  ["Other", msg("Other")],
];

const LOOK: Record<string, [string, LucideIcon]> = {
  "Cheating or abuse": ["danger", Crosshair],
  Harassment: ["warning", MessageSquareWarning],
  "Offensive name": ["info", UserX],
  Spam: ["violet", Repeat2],
};

// (Own keys only: a reason is whatever text the game sent, "constructor" too.)
export const reasonLook = (reason: string): [string, LucideIcon] => (Object.hasOwn(LOOK, reason) ? LOOK[reason] : undefined) ?? ["", CircleHelp];

/** A reason's name in the language chosen. */
export const reasonName = (reason: string) => locale.t(REPORT_REASONS.find(([v]) => v === reason)?.[1] ?? reason);
