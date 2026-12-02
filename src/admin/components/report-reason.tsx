"use client";

import { CircleHelp, Crosshair, MessageSquareWarning, Repeat2, UserX, type LucideIcon } from "lucide-react";
import { msg } from "@/admin/i18n";
import { useLocale } from "./providers/locale";
import { Badge } from "./ui/bits";

// Reports keep their reason as the game names it (in English).
export const REPORT_REASONS: [string, string][] = [
  ["Harassment", msg("Harassment")],
  ["Cheating or abuse", msg("Cheating or abuse")],
  ["Offensive name", msg("Offensive name")],
  ["Spam", msg("Spam")],
  ["Other", msg("Other")],
];

/** Each reason's tone and icon (the icon too, so colour is never the only sign). */
const LOOK: Record<string, [string, LucideIcon]> = {
  "Cheating or abuse": ["danger", Crosshair],
  Harassment: ["warning", MessageSquareWarning],
  "Offensive name": ["info", UserX],
  Spam: ["violet", Repeat2],
};

// (Own keys only: a reason is whatever text the game sent, "constructor" too.)
export const reasonLook = (reason: string): [string, LucideIcon] => (Object.hasOwn(LOOK, reason) ? LOOK[reason] : ["", CircleHelp]);

/** A reason's name in the language chosen. */
export function useReasonName() {
  const { t } = useLocale();
  return (reason: string) => t(REPORT_REASONS.find(([v]) => v === reason)?.[1] || reason);
}

export function ReasonBadge({ reason }: { reason: string }) {
  const name = useReasonName();
  const [tone, Icon] = reasonLook(reason);
  return (
    <Badge kind={tone} icon={Icon}>
      {name(reason)}
    </Badge>
  );
}
