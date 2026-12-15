<script lang="ts">
  import { Eye, Pin } from "@lucide/svelte";
  import { api } from "#lib/api.ts";
  import Counter from "#lib/components/Counter.svelte";
  import { charCount, oneLine } from "#lib/format.ts";
  import { locale } from "#lib/locale.svelte.ts";
  import { useRefresh } from "#lib/query.svelte.ts";
  import { attempt } from "#lib/toasts.svelte.ts";
  import { Busy } from "#lib/ui/busy.svelte.ts";
  import Modal from "#lib/ui/Modal.svelte";
  import Segmented from "#lib/ui/Segmented.svelte";
  import Spinner from "#lib/ui/Spinner.svelte";
  import { NOTE_BUTTONS, NOTE_KINDS, type NoteKind } from "./board.ts";
  import NoteView from "./NoteView.svelte";

  /** A note for the lounge's board: its text, kind, button, how long it
   * stays and whether it is pinned, with the note as players will see it. */
  let { onClose }: { onClose: () => void } = $props();

  const DAYS = [1, 3, 7, 14, 30];
  const { t, tf, tn } = locale;
  const id = $props.id();
  const refresh = useRefresh();
  const putting = new Busy();
  let text = $state("");
  let kind = $state<NoteKind>("notice");
  let button = $state("");
  let days = $state("");
  let pinned = $state(false);
  let bad = $state(false);
  let field: HTMLTextAreaElement | null = $state(null);
  const preview = $derived(oneLine(text).trim());
  const empty = $derived(bad && !preview);

  async function put() {
    if (!preview) {
      bad = true;
      field?.focus();
      return;
    }
    const body = { text: preview, days: days ? Number(days) : null, kind, action: button || null, pinned };
    if (await putting.run(() => attempt(() => api("/board", { method: "POST", body }), t("On the board.")))) {
      void refresh();
      onClose();
    }
  }
</script>

{#snippet placeholder()}<span class="faint">{t("The note shows here as players see it.")}</span>{/snippet}

<Modal title={t("Put up a note")} text={t("Notes stay on the lounge's board for everyone, until they expire or are taken down.")} icon={Pin} wide {onClose}>
  <div class="field">
    <label class="label" for={id}>
      <span>{t("Note")}</span>
      <Counter n={charCount(text)} max={400} />
    </label>
    <textarea bind:this={field} {id} class={["textarea", empty && "invalid"]} rows={4} maxlength={400}
      placeholder={t("A note that stays on the lounge's board: an event, a rule, news")} aria-invalid={empty || undefined} bind:value={text}></textarea>
    {#if empty}<div class="error-text">{t("Write a note.")}</div>{:else}<div class="hint">{t("Players see it as written (in one language).")}</div>{/if}
  </div>
  <div class="grid-2">
    <div class="field">
      <span class="label">{t("Kind of note")}</span>
      <Segmented name={t("Kind of note")} value={kind} onChange={(v) => (kind = v)} options={NOTE_KINDS.map(([v, l]) => [v, t(l)])} />
    </div>
    <div class="field">
      <label class="label" for={id + "-b"}>{t("Button")}</label>
      <select id={id + "-b"} class="select" bind:value={button}>
        {#each NOTE_BUTTONS as [v, l] (v)}
          <option value={v}>{v ? tf("Button: {name}", { name: t(l) }) : t(l)}</option>
        {/each}
      </select>
    </div>
  </div>
  <div class="grid-2">
    <div class="field">
      <label class="label" for={id + "-d"}>{t("Up for")}</label>
      <select id={id + "-d"} class="select" bind:value={days}>
        <option value="">{t("Until taken down")}</option>
        {#each DAYS as d (d)}
          <option value={String(d)}>{tn(d, "{n} day", "{n} days")}</option>
        {/each}
      </select>
    </div>
    <div class="field">
      <span class="label">{t("Place")}</span>
      <label class="check ops-check-box">
        <input type="checkbox" bind:checked={pinned} />
        {t("Pinned at the top")}
      </label>
    </div>
  </div>
  <div class="ops-preview" aria-live="polite">
    <span class="ops-preview-label"><Eye class="icon" aria-hidden="true" />{t("On the board")}</span>
    <NoteView {kind} {pinned} {button} text={preview || placeholder} />
  </div>
  {#snippet footer()}
    <button type="button" class="btn" onclick={onClose}>{t("Cancel")}</button>
    <button type="button" data-primary class="btn primary" disabled={putting.busy} onclick={() => void put()}>
      {#if putting.busy}<Spinner />{:else}<Pin class="icon" aria-hidden="true" />{/if}
      {t("Put on the board")}
    </button>
  {/snippet}
</Modal>
