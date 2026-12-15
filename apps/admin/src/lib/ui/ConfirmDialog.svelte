<script lang="ts">
  import { TriangleAlert } from "@lucide/svelte";
  import type { ConfirmOptions } from "#lib/dialogs.svelte.ts";
  import { locale } from "#lib/locale.svelte.ts";
  import Modal from "./Modal.svelte";

  let { title, text, confirm, tone = "danger", icon = TriangleAlert, quote, details, onAnswer }: ConfirmOptions & {
    onAnswer: (yes: boolean) => void;
    onClose: () => void;
  } = $props();

  const { t } = locale;
  let cancelBtn: HTMLButtonElement | undefined = $state();
  let okBtn: HTMLButtonElement | undefined = $state();
</script>

<!-- For something that can't be taken back, Enter means "Cancel". -->
<Modal {title} {text} {icon} {tone} onClose={() => onAnswer(false)} initialFocus={() => (tone === "danger" ? cancelBtn : okBtn)}>
  {#if quote}<div class="preview-box">{#if quote.lead}<b>{quote.lead}: </b>{/if}{quote.text}</div>{/if}
  {@render details?.()}
  {#snippet footer()}
    <button bind:this={cancelBtn} type="button" class="btn" onclick={() => onAnswer(false)}>{t("Cancel")}</button>
    <button bind:this={okBtn} type="button" data-primary class={["btn", tone === "danger" ? "danger" : "primary"]} onclick={() => onAnswer(true)}>
      {confirm || t("Confirm")}
    </button>
  {/snippet}
</Modal>
