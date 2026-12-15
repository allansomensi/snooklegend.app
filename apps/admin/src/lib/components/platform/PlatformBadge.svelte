<script lang="ts">
  import { channelName, clientName, platformIcon, platformName } from "#lib/platform.ts";
  import type { ClientInfo } from "#lib/types.ts";
  import Badge from "#lib/ui/Badge.svelte";

  /** A game's platform and channel, as a badge (its version and processor
   * on hover). `short`: the platform alone. */
  let { client, short = false }: { client?: ClientInfo | null | undefined; short?: boolean } = $props();
  const c = $derived(client ?? { platform: "unknown" as const, channel: "unknown" as const });
  const detail = $derived([platformName(c.platform), channelName(c.channel), client?.version, client?.arch].filter(Boolean).join(" · "));
</script>

<Badge kind={c.platform === "unknown" ? "" : "info"} icon={platformIcon(c.platform)} title={detail}>
  {short ? platformName(c.platform) : clientName(c)}
</Badge>
