<script lang="ts">
  // A line icon (Lucide) in an island; the same as Icon.astro.
  import { ICONS, type IconName } from "../lib/icons";

  let { name, class: className = "size-4" }: { name: IconName; class?: string } = $props();
</script>

<svg
  xmlns="http://www.w3.org/2000/svg"
  width="24"
  height="24"
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
  class={className}
  aria-hidden="true"
>
  <!-- The icon's markup is a constant of lib/icons.ts, never text from a visitor or a server. -->
  <!-- eslint-disable-next-line svelte/no-at-html-tags -->
  {@html ICONS[name]}
</svg>
