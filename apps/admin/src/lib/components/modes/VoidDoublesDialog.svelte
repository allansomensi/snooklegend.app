<script lang="ts">
  import { Undo2 } from "@lucide/svelte";
  import { oneLine } from "#lib/format.ts";
  import { locale } from "#lib/locale.svelte.ts";
  import { fourPlayers, givenBack, teamName } from "#lib/modes.ts";
  import type { DoublesGame, Preview } from "#lib/types.ts";
  import FormDialog, { type Values } from "#lib/ui/FormDialog.svelte";
  import "#lib/styles/modes.css";

  /** A rated doubles game annulled, with the reason the four read
   * (`modeActions().voidDoubles` sends it): what each one gets back shows
   * above it, and the preview shows each one's notification. */
  let { g, preview, onSubmit, onClose }: {
    g: Pick<DoublesGame, "id" | "teams" | "deltas">;
    preview: (body: { reason: string }) => Promise<Preview | null>;
    onSubmit: (body: { reason: string }) => Promise<void>;
    onClose: () => void;
  } = $props();

  const { t, tf, fmtNum } = locale;
  const back = $derived(givenBack(g));
  const body = (v: Values) => ({ reason: oneLine(v.reason) });
</script>

{#snippet givenBackList()}
  <div class="given-back" role="group" aria-label={t("Given back")}>
    <span class="gb-title">{t("Given back")}</span>
    {#each back as b (b.name)}
      <span class="gb">
        <span>{b.name}</span>
        <b class={["delta", b.back > 0 && "up", b.back < 0 && "down"]}>{(b.back > 0 ? "+" : "") + fmtNum(b.back)}</b>
      </span>
    {/each}
  </div>
{/snippet}

<FormDialog
  title={tf("Annul doubles game #{id}?", { id: g.id })}
  icon={Undo2}
  tone="danger"
  wide
  text={tf("{a} and {b} get their doubles rating change back; it leaves their rated games and wins, and a peak it made goes back. Once only: it can't be undone.", {
    a: teamName(g.teams[0]),
    b: teamName(g.teams[1]),
  })}
  fields={[
    { type: "node", name: "given-back", node: givenBackList },
    { name: "reason", label: t("Reason (shown to the four players)"), type: "textarea", rows: 2, required: true, max: 300 },
  ]}
  preview={(v) => preview(body(v))}
  previewNames={fourPlayers(g)}
  submit={t("Annul the game")}
  submitKind="danger"
  onSubmit={(v) => onSubmit(body(v))}
  {onClose}
/>
