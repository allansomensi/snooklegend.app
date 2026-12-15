<script lang="ts">
  import { reasonLook, reasonName } from "#lib/reasons.ts";
  import Badge from "#lib/ui/Badge.svelte";

  let { reason }: { reason: string } = $props();
  const look = $derived(reasonLook(reason));
</script>

<Badge kind={look[0]} icon={look[1]}>{reasonName(reason)}</Badge>
