<script lang="ts">
  import { Check, Copy } from "@lucide/svelte";
  import { locale } from "#lib/locale.svelte.ts";

  /** Copies a text, with a check mark for a moment. */
  let { text, label }: { text: string; label: string } = $props();
  const { t } = locale;
  let done = $state(false);

  function copy() {
    void navigator.clipboard?.writeText(text).then(() => {
      done = true;
      setTimeout(() => (done = false), 1600);
    });
  }
</script>

<button type="button" class="btn" onclick={copy}>
  {#if done}<Check class="icon" aria-hidden="true" />{t("Copied")}{:else}<Copy class="icon" aria-hidden="true" />{label}{/if}
</button>
