<script lang="ts">
  import type { Snippet } from "svelte";
  import type { ClassValue } from "svelte/elements";

  let { children, class: cls = "" }: { children: Snippet; class?: ClassValue } = $props();
</script>

<section class={["card", cls]}>{@render children()}</section>
