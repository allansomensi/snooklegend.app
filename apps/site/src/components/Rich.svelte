<script lang="ts">
  // A step of the install instructions, with its file names, commands and
  // paths in a monospace font.
  import { richParts } from "../lib/text";

  let { text }: { text: string } = $props();
  const parts = $derived(richParts(text));
</script>

{#each parts as part, i (i)}{#if i % 2 === 1}<code class="rounded-md bg-white/[0.07] px-1.5 py-0.5 font-mono text-[0.88em] text-gold-200">{part}</code>{:else}{part}{/if}{/each}
