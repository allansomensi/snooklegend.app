<script lang="ts">
  import { Eye, Megaphone, Send } from "@lucide/svelte";
  import { api } from "#lib/api.ts";
  import Counter from "#lib/components/Counter.svelte";
  import { charCount, oneLine } from "#lib/format.ts";
  import { locale } from "#lib/locale.svelte.ts";
  import { useRefresh } from "#lib/query.svelte.ts";
  import { attempt } from "#lib/toasts.svelte.ts";
  import { Busy } from "#lib/ui/busy.svelte.ts";
  import Modal from "#lib/ui/Modal.svelte";
  import Spinner from "#lib/ui/Spinner.svelte";

  /** A message to everyone in the lounge, now (the lounge chat, highlighted). */
  let { onClose }: { onClose: () => void } = $props();

  const { t } = locale;
  const id = $props.id();
  const refresh = useRefresh();
  const sending = new Busy();
  let text = $state("");
  let bad = $state(false);
  let field: HTMLTextAreaElement | null = $state(null);
  const line = $derived(oneLine(text).trim());
  const empty = $derived(bad && !line);

  async function send() {
    if (!line) {
      bad = true;
      field?.focus();
      return;
    }
    if (await sending.run(() => attempt(() => api("/announce", { method: "POST", body: { text: line } }), t("Announcement sent.")))) {
      void refresh();
      onClose();
    }
  }

  function onkeydown(e: KeyboardEvent) {
    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      void send();
    }
  }
</script>

<Modal title={t("Send an announcement")} text={t("Everyone in the lounge sees it in the chat, highlighted.")} icon={Megaphone} tone="info" {onClose}>
  <div class="field">
    <label class="label" for={id}>
      <span>{t("Message")}</span>
      <Counter n={charCount(text)} max={200} />
    </label>
    <textarea bind:this={field} {id} class={["textarea", empty && "invalid"]} rows={3} maxlength={200} placeholder={t("A message to everyone in the lounge, now")}
      aria-invalid={empty || undefined} bind:value={text} {onkeydown}></textarea>
    <div class={empty ? "error-text" : "hint"}>{empty ? t("Write a message.") : t("Sent at once; it can't be taken back. Ctrl+Enter sends.")}</div>
  </div>
  <div class="ops-preview" aria-live="polite">
    <span class="ops-preview-label"><Eye class="icon" aria-hidden="true" />{t("In the lounge chat")}</span>
    <div class="ops-chat-line">
      <Megaphone class="icon" aria-hidden="true" />
      <span>{#if line}{line}{:else}<span class="faint">{t("The announcement shows here as players see it.")}</span>{/if}</span>
    </div>
  </div>
  {#snippet footer()}
    <button type="button" class="btn" onclick={onClose}>{t("Cancel")}</button>
    <button type="button" data-primary class="btn primary" disabled={sending.busy} onclick={() => void send()}>
      {#if sending.busy}<Spinner />{:else}<Send class="icon" aria-hidden="true" />{/if}
      {t("Send to the lounge")}
    </button>
  {/snippet}
</Modal>
