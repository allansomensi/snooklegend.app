<script lang="ts" module>
  // The parts of the player's windows (actions.svelte.ts) drawn from their
  // values alone: a mute's end, a ban as the player reads it, what each
  // role may do, what ending a live game does.
  import { nowSecs, oneLine } from "#lib/format.ts";
  import { locale } from "#lib/locale.svelte.ts";
  import type { FieldValue, Values } from "#lib/ui/FormDialog.svelte";
  import { roleLabel } from "#lib/words.ts";

  export { banPreview, muteUntil, resultHelp, rolesHelp };

  const { t, tf, fmtDate } = locale;
</script>

<!-- A mute's end: a time to choose ("Until…"), or the one a length gives. -->
{#snippet muteUntil(value: FieldValue, set: (v: FieldValue) => void, all: Values)}
  {#if all.minutes === "until"}
    <input class="input" type="datetime-local" aria-label={t("Muted until")} value={String(value)} oninput={(e) => set(e.currentTarget.value)} />
  {:else}
    <span class="hint">{tf("Until {when}", { when: fmtDate(nowSecs() + Number(all.minutes) * 60) })}</span>
  {/if}
{/snippet}

<!-- What the banned player reads. -->
{#snippet banPreview(v: Values)}
  {@const hours = Number(v.hours)}
  {@const reason = oneLine(v.reason) || "…"}
  <div class="preview-box">
    <span class="faint">{t("The player reads")}</span>
    {hours ? tf("Your account was suspended for {hours} hours: {reason}", { hours, reason }) : tf("Your account was banned: {reason}", { reason })}
  </div>
{/snippet}

{#snippet rolesHelp()}
  <div class="hint stack">
    <span><b>{roleLabel("moderator")}: </b>{t("reports, warnings, mutes, bans, the chat and the board.")}</span>
    <span><b>{roleLabel("admin")}: </b>{t("everything, with roles, renames, passwords, coins and the server.")}</span>
  </div>
{/snippet}

<!-- What ending a live game with this result does. -->
{#snippet resultHelp(v: Values)}
  <div class="hint">
    {v.winner === "none" ? t("Nothing is recorded, no rating changes; both are sent back to sign in.") : t("Rated as a resignation; a tournament goes on.")}
  </div>
{/snippet}
