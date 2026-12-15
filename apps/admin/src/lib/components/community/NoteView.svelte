<script lang="ts">
  import { Pin } from "@lucide/svelte";
  import type { Snippet } from "svelte";
  import { locale } from "#lib/locale.svelte.ts";
  import Badge from "#lib/ui/Badge.svelte";
  import { buttonName, KIND_TONE, kindName } from "./board.ts";

  /** A note as players see it on the lounge's board. */
  let { kind, text, pinned = false, button, children }: {
    kind: string;
    text: string | Snippet;
    pinned?: boolean | undefined;
    button?: string | null | undefined;
    children?: Snippet;
  } = $props();

  const { t } = locale;
</script>

<div class={["board-note ops-note", kind]}>
  <div class="bn-meta">
    <span class={["ops-note-kind", KIND_TONE[kind]]}>{t(kindName(kind))}</span>
    {#if pinned}<Badge kind="accent" icon={Pin}>{t("Pinned")}</Badge>{/if}
  </div>
  <div class="bn-text">{#if typeof text === "string"}{text}{:else}{@render text()}{/if}</div>
  {#if button}<span class="btn sm bn-button" aria-hidden="true">{t(buttonName(button))}</span>{/if}
  {@render children?.()}
</div>
