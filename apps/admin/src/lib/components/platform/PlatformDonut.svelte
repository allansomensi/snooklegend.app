<script lang="ts">
  import { locale } from "#lib/locale.svelte.ts";
  import { PLATFORM_COLOR, platformCounts, platformIcon, platformName, PLATFORMS } from "#lib/platform.ts";
  import type { PlatformId } from "#lib/types.ts";
  import Donut from "#lib/ui/charts/Donut.svelte";
  import Labeled from "./Labeled.svelte";

  /**
   * Players by platform as a ring, each platform in its own colour, the total
   * in the middle, and a legend with each platform's icon, number and share
   * (the platforms with none are left out; "unknown" last).
   */
  let { counts, totalLabel }: { counts: Partial<Record<string, number>> | null | undefined; totalLabel?: string | undefined } = $props();
  const { t } = locale;
  const by = $derived(platformCounts(counts));
  const parts = $derived(
    PLATFORMS.filter((p) => by[p] > 0)
      .sort((a, b) => Number(a === "unknown") - Number(b === "unknown") || by[b] - by[a])
      .map((p) => ({ key: p, value: by[p], cls: PLATFORM_COLOR[p], label, text: platformName(p) })),
  );
</script>

{#snippet label(key: string)}
  {@const p = key as PlatformId}
  <Labeled icon={platformIcon(p)}>{platformName(p)}</Labeled>
{/snippet}

<Donut class="geo-pdonut" {totalLabel} empty={t("Nobody yet")} {parts} />
