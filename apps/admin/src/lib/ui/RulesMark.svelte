<script lang="ts">
  import { Globe } from "@lucide/svelte";
  import type { RulesId } from "#lib/types.ts";
  import Flag from "./Flag.svelte";

  /** The rules' mark, as in the game: Brazil's flag, or a globe. */
  let { rules }: { rules: RulesId } = $props();
</script>

{#if rules === "official"}<Globe class="icon rules-mark" aria-hidden="true" />{:else}<Flag code="BR" class="rules-mark" />{/if}
