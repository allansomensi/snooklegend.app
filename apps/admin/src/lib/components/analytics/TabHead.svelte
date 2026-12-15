<script lang="ts">
  import type { Snippet } from "svelte";

  /**
   * A tab's heading: what it answers (a title and a line under it) on the
   * left; its controls and the time of its data on the right, wrapping under
   * the title when narrow.
   */
  let { title, sub, children }: { title: string | Snippet; sub?: string | Snippet | undefined; children?: Snippet | undefined } = $props();
</script>

<div class="geo-tabhead">
  <div class="geo-tabhead-text">
    <h2>{#if typeof title === "string"}{title}{:else}{@render title()}{/if}</h2>
    {#if sub}<div class="geo-tabhead-sub">{#if typeof sub === "string"}{sub}{:else}{@render sub()}{/if}</div>{/if}
  </div>
  {#if children}<div class="geo-tabhead-side">{@render children()}</div>{/if}
</div>
