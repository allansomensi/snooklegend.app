<script lang="ts">
  import { Download } from "@lucide/svelte";
  import { saveFile } from "#lib/download.ts";
  import { locale } from "#lib/locale.svelte.ts";
  import CopyButton from "./CopyButton.svelte";

  /** Recovery codes, shown once: to copy or save as a file. */
  let { codes, username }: { codes: string[]; username: string } = $props();
  const { t } = locale;
  const text = $derived(codes.join("\n"));

  function file() {
    const body =
      t("Snook Legend staff portal: recovery codes for") + " " + username + "\n" +
      t("Each code works once, instead of a code from the app.") + "\n\n" + text + "\n";
    saveFile("snook-legend-recovery-codes-" + username + ".txt", new Blob([body], { type: "text/plain" }));
  }
</script>

<div class="recovery">
  <ul class="recovery-codes mono">
    {#each codes as c (c)}<li>{c}</li>{/each}
  </ul>
  <div class="two-step-actions">
    <CopyButton {text} label={t("Copy the codes")} />
    <button type="button" class="btn" onclick={file}><Download class="icon" aria-hidden="true" />{t("Save as a file")}</button>
  </div>
</div>
