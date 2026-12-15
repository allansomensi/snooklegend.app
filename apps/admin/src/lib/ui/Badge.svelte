<script lang="ts">
  import type { LucideIcon } from "@lucide/svelte";
  import type { Snippet } from "svelte";

  let { children, kind = "", icon: Icon, title }: { children?: Snippet; kind?: string; icon?: LucideIcon | undefined; title?: string | undefined } = $props();
</script>

<span class={["badge", kind]} {title}>
  {#if Icon}<Icon class="icon" aria-hidden="true" />{/if}
  {@render children?.()}
</span>
