<script lang="ts">
  import { platformIcon, platformName } from "#lib/platform.ts";
  import type { PlatformId } from "#lib/types.ts";
  import Badge from "#lib/ui/Badge.svelte";

  /** Platforms as badges, one each, in the order given (nothing for none). */
  let { platforms }: { platforms: PlatformId[] } = $props();
</script>

<span class="badges">
  {#each platforms as p (p)}<Badge kind={p === "unknown" ? "" : "info"} icon={platformIcon(p)}>{platformName(p)}</Badge>{/each}
</span>
