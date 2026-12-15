// Words the portal puts on the server's values, in the language chosen.
import { locale } from "./locale.svelte.ts";
import type { PerRules, Role, RulesId } from "./types.ts";

/** A role in words ("Administrator"). */
export function roleLabel(role?: Role | string): string {
  const { t } = locale;
  return ({ admin: t("Administrator"), moderator: t("Moderator"), player: t("Player") } as Record<string, string>)[role || ""] || role || "";
}

/** The rules' name ("Official rules"). */
export const rulesName = (r: RulesId) => (r === "official" ? locale.t("Official rules") : locale.t("Brazilian rules"));

/** The rules' short name ("Official"). */
export const rulesShort = (r: RulesId) => (r === "official" ? locale.t("Official") : locale.t("Brazilian"));

/** A number under each of the rules, in words ("3 Brazilian · 1 official"). */
export const perRules = (n?: PerRules) =>
  locale.tf("{brazilian} Brazilian · {official} official", { brazilian: locale.fmtNum(n?.brazilian || 0), official: locale.fmtNum(n?.official || 0) });

/** "Level 23 · 1,230 / 2,890 XP to the next" (or the top level). */
export function levelTip(u: { level?: number; level_xp?: number; level_span?: number }): string {
  const { t, tf, fmtNum } = locale;
  const head = tf("Level {n}", { n: fmtNum(u.level || 0) });
  if (u.level_span == null) return head;
  if (!u.level_span) return head + " · " + t("the top level");
  return head + " · " + tf("{into} / {span} XP to the next", { into: fmtNum(u.level_xp || 0), span: fmtNum(u.level_span) });
}

/** A player's page ("/players/ana", or one of its tabs). */
export const playerHref = (name: string, tab?: string) => "/players/" + encodeURIComponent(name) + (tab && tab !== "overview" ? "/" + tab : "");
