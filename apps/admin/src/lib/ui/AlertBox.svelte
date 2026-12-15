<script lang="ts">
  import { Info, TriangleAlert } from "@lucide/svelte";
  import type { Snippet } from "svelte";

  let { tone, title, text, action }: {
    tone: "danger" | "warning" | "info" | "success";
    title: string | Snippet;
    text?: string | Snippet | undefined;
    action?: Snippet | undefined;
  } = $props();
  const Icon = $derived(tone === "danger" || tone === "warning" ? TriangleAlert : Info);
</script>

<div class={["alert", tone]}>
  <Icon class="icon" aria-hidden="true" />
  <div class="alert-body grow">
    <b>{#if typeof title === "string"}{title}{:else}{@render title()}{/if}</b>
    {#if text}<span>{#if typeof text === "string"}{text}{:else}{@render text()}{/if}</span>{/if}
  </div>
  {@render action?.()}
</div>
