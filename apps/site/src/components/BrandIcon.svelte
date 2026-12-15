<script lang="ts">
  // A logo in an island; the same as BrandIcon.astro.
  import { BRAND_ICONS, type BrandName } from "../lib/brand-icons";

  let { name, class: className = "size-4" }: { name: BrandName; class?: string } = $props();
</script>

<!-- The logo's markup is a constant of lib/brand-icons.ts, never text from a visitor or a server. -->
<!-- eslint-disable-next-line svelte/no-at-html-tags -->
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" class={className} aria-hidden="true">{@html BRAND_ICONS[name]}</svg>
