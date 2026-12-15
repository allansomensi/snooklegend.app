<script lang="ts">
  import { auditLabel, auditLook, auditTarget } from "#lib/audit.ts";
  import type { AuditEntry } from "#lib/types.ts";
  import TimeAgo from "#lib/ui/TimeAgo.svelte";

  /** A staff action in a short list (the dashboard). */
  let { e }: { e: AuditEntry } = $props();
  const look = $derived(auditLook(e.action));
  const Icon = $derived(look[1]);
  const login = $derived(e.action === "login");
</script>

<div class="mi">
  <span class={["tl-dot", look[0]]}><Icon class="icon" aria-hidden="true" /></span>
  <div class="mi-main">
    <span><b>{e.staff}</b> · {auditLabel(e.action)}{#if !login}{e.target ? " · " : ""}{auditTarget(e)}{/if}</span>
    {#if e.details && !login}<span class="mi-sub ellipsis">{e.details}</span>{/if}
  </div>
  <span class="mi-side"><TimeAgo at={e.at} /></span>
</div>
