<script lang="ts">
  import { avatarSrc } from "#lib/avatars.ts";
  import { hue } from "#lib/format.ts";

  /** A player's picture: the game's (`code`, from the API) or, without
   * one, their initial on a colour of their name. */
  let { name, size = "", code }: { name: string; size?: "" | "xs" | "sm" | "lg"; code?: string | null | undefined } = $props();
  const src = $derived(avatarSrc(code));
</script>

{#if src}
  <span class={["avatar pic", size]} aria-hidden="true"><img {src} alt="" loading="lazy" decoding="async" /></span>
{:else}
  <span class={["avatar", size]} aria-hidden="true" style:background={`hsl(${hue(name)} 38% 38%)`}>{String(name || "?").slice(0, 1)}</span>
{/if}
