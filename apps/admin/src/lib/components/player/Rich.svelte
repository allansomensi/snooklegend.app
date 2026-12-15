<script lang="ts">
  import type { Snippet } from "svelte";

  /** A translated text with snippets in place of its {placeholders}:
   *
   *     {#snippet ip()}<span class="ip">{address}</span>{/snippet}
   *     <Rich text={t("from {ip}")} parts={{ ip }} />
   */
  let { text, parts }: { text: string; parts: Record<string, Snippet> } = $props();
  const bits = $derived(text.split(/(\{\w+\})/g));
  const partOf = (bit: string) => {
    const name = bit.match(/^\{(\w+)\}$/)?.[1];
    return name !== undefined && Object.hasOwn(parts, name) ? parts[name] : undefined;
  };
</script>

{#each bits as bit, k (k)}
  {@const part = partOf(bit)}
  {#if part}{@render part()}{:else}{bit}{/if}
{/each}
