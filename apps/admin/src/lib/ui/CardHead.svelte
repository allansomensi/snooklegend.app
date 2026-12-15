<script lang="ts">
  import type { LucideIcon } from "@lucide/svelte";
  import type { Snippet } from "svelte";

  let { title, sub, icon: Icon, children }: {
    title: string | Snippet;
    sub?: string | Snippet | undefined;
    icon?: LucideIcon | undefined;
    /** Controls on the right (a filter, a button). */
    children?: Snippet;
  } = $props();
</script>

<div class="card-head">
  <div class="card-title">
    {#if Icon}<span class="card-icon" aria-hidden="true"><Icon class="icon" /></span>{/if}
    <div>
      <h3>{#if typeof title === "string"}{title}{:else}{@render title()}{/if}</h3>
      {#if sub}<div class="sub">{#if typeof sub === "string"}{sub}{:else}{@render sub()}{/if}</div>{/if}
    </div>
  </div>
  {#if children}<div class="row">{@render children()}</div>{/if}
</div>
