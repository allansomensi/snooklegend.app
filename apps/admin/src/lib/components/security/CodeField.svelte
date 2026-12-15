<script lang="ts">
  import { locale } from "#lib/locale.svelte.ts";

  /** The field for a code of the app (or a recovery code). */
  let { id, value = $bindable(""), recovery = false, ref = $bindable(null) }: {
    id: string;
    value?: string;
    /** A recovery code may be typed instead. */
    recovery?: boolean;
    ref?: HTMLInputElement | null;
  } = $props();
  const { t } = locale;
</script>

<div class="field">
  <label class="label" for={id}>{recovery ? t("Code from the app or a recovery code") : t("Code from the app")}</label>
  <input bind:this={ref} bind:value {id} class="input code-input mono" inputmode={recovery ? "text" : "numeric"} autocomplete="one-time-code"
    autocapitalize="off" spellcheck={false} maxlength={12} placeholder="123456" />
  {#if recovery}<span class="hint">{t("Lost your phone? Each recovery code works once.")}</span>{/if}
</div>
