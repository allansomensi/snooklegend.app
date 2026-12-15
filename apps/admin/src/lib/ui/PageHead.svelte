<script lang="ts">
  import type { LucideIcon } from "@lucide/svelte";
  import type { Snippet } from "svelte";

  let { title, sub, eyebrow, icon: Icon, children }: {
    /** The page's name: words, or a snippet (with badges beside it). */
    title: string | Snippet;
    sub?: string | Snippet | undefined;
    /** Above the title: the section the page is in (words), or a way back. */
    eyebrow?: string | Snippet | undefined;
    icon?: LucideIcon | undefined;
    /** The page's actions, on the right. */
    children?: Snippet;
  } = $props();
</script>

<div class="page-head">
  <div>
    {#if eyebrow}
      <div class="eyebrow">
        {#if Icon}<Icon class="icon" aria-hidden="true" />{/if}
        {#if typeof eyebrow === "string"}{eyebrow}{:else}{@render eyebrow()}{/if}
      </div>
    {/if}
    <h1>{#if typeof title === "string"}{title}{:else}{@render title()}{/if}</h1>
    {#if sub}<div class="sub">{#if typeof sub === "string"}{sub}{:else}{@render sub()}{/if}</div>{/if}
  </div>
  {#if children}<div class="head-actions">{@render children()}</div>{/if}
</div>
