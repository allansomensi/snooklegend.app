<script lang="ts">
  import { playerHref } from "#lib/words.ts";
  import Avatar from "./Avatar.svelte";

  let { name, avatar = true, code }: { name?: string | null | undefined; avatar?: boolean; code?: string | null | undefined } = $props();
</script>

{#if name}
  <span class="person">
    {#if avatar}<Avatar {name} size="sm" {code} />{/if}
    <a class="name" href={playerHref(name)} onclick={(e) => e.stopPropagation()}>{name}</a>
  </span>
{:else}
  <span class="faint">—</span>
{/if}
