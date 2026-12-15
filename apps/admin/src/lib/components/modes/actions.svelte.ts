// What administrators do to 0.12's modes: annul a doubles game, take an
// attempt against the clock off the ranking. Each asks first.
import { Timer } from "@lucide/svelte";
import { api, seg } from "#lib/api.ts";
import { previewCall } from "#lib/components/player/actions.svelte.ts";
import { dialogs } from "#lib/dialogs.svelte.ts";
import { oneLine } from "#lib/format.ts";
import { msg } from "#lib/i18n/index.ts";
import { locale } from "#lib/locale.svelte.ts";
import { clockTime, parseClockRemoved } from "#lib/modes.ts";
import { useRefresh } from "#lib/query.svelte.ts";
import { toast } from "#lib/toasts.svelte.ts";
import type { ClockAttempt, DoublesGame } from "#lib/types.ts";
import FormDialog from "#lib/ui/FormDialog.svelte";
import VoidDoublesDialog from "./VoidDoublesDialog.svelte";

/** Reasons offered for taking an attempt off the ranking. */
const CLOCK_REASONS = [msg("Times impossible for a human"), msg("Cheating"), msg("A bug of the game"), msg("Played on someone else's account")];

/** The actions on the modes, each in its window. `after` runs once it
 * worked (else the page refreshes). Call it while the component is set up
 * (it reads the query client). */
export function modeActions() {
  const { t, tf } = locale;
  const refresh = useRefresh();
  const done = (after?: () => void) => (after ? after() : void refresh());

  return {
    /** Annuls a rated doubles game: the four get their rating change back
     * and are told (the preview shows each one's notification). */
    voidDoubles(g: Pick<DoublesGame, "id" | "teams" | "deltas">, after?: () => void) {
      dialogs.open(VoidDoublesDialog, {
        g,
        preview: (body) => previewCall("/doubles/" + seg(g.id) + "/void", body),
        onSubmit: async (body) => {
          await api("/doubles/" + seg(g.id) + "/void", { method: "POST", body });
          toast(t("Doubles game annulled."), "success");
          done(after);
        },
      });
    },

    /** Takes a counted attempt off its week's ranking: the player's best of
     * that week is worked out again from their other attempts. */
    removeAttempt(a: Pick<ClockAttempt, "id" | "username" | "ms" | "time" | "week">, after?: () => void) {
      const time = a.time || (a.ms !== null ? clockTime(a.ms) : "—");
      dialogs.open(FormDialog, {
        title: tf("Take {name}'s {time} off the ranking?", { name: a.username, time }),
        icon: Timer,
        tone: "danger",
        text: t(
          "Their best of that week is worked out again from their other attempts (none left: they leave its table). A prize already paid isn't taken back: adjust the wallet for that. Once only.",
        ),
        fields: [
          { type: "chips", name: "chips-reason", target: "reason", options: CLOCK_REASONS.map((r) => t(r)) },
          { name: "reason", label: t("Reason (kept in the audit log)"), type: "textarea", rows: 2, required: true, max: 300, placeholder: t("Write the reason, or pick one above") },
        ],
        submit: t("Take it off"),
        submitKind: "danger",
        onSubmit: async (v) => {
          const r = parseClockRemoved(await api("/time-attack/attempts/" + seg(a.id) + "/remove", { method: "POST", body: { reason: oneLine(v.reason) } }));
          const best = r?.best_ms ?? null;
          toast(
            best === null
              ? tf("Taken off. {name} has no other time that week.", { name: a.username })
              : tf("Taken off. {name}'s best of that week is now {time}.", { name: a.username, time: clockTime(best) }),
            "success",
          );
          done(after);
        },
      });
    },
  };
}
