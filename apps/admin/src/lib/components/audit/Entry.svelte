<script lang="ts">
  import { auditLabel, auditLook, auditTarget, PLAYER_ACTIONS } from "#lib/audit.ts";
  import { locale } from "#lib/locale.svelte.ts";
  import { session } from "#lib/session.svelte.ts";
  import type { AuditEntry } from "#lib/types.ts";
  import Badge from "#lib/ui/Badge.svelte";
  import PersonLink from "#lib/ui/PersonLink.svelte";

  /** One staff action: when, who, what (its badge), on whom or what, and its details. */
  let { e }: { e: AuditEntry } = $props();

  const { t, fmtClock, fmtDate } = locale;
  const look = $derived(auditLook(e.action));
  const login = $derived(e.action === "login");
  // "from {ip}" around the address.
  const fromIp = $derived(t("from {ip}").split("{ip}"));
</script>

<li class="mod-entry">
  <time class="mod-time" datetime={new Date(e.at * 1000).toISOString()} title={fmtDate(e.at)}>{fmtClock(e.at)}</time>
  <span class="mod-entry-staff">
    <PersonLink name={e.staff} />
  </span>
  <span class="mod-entry-action">
    <Badge kind={look[0]} icon={look[1]}>{auditLabel(e.action)}</Badge>
  </span>
  <span class="mod-entry-target">
    {#if !login && e.target && PLAYER_ACTIONS.has(e.action)}
      <PersonLink name={e.target} avatar={false} />
    {:else if !login && e.target}
      <span class={{ mono: /^#?\d+$/.test(e.target) }} title={auditTarget(e)}>{auditTarget(e)}</span>
    {:else}
      <span class="faint">—</span>
    {/if}
  </span>
  <!-- A sign-in's address: administrators only (the server sends it to
       them alone), and never a place. -->
  <span class="mod-entry-details">
    {#if !login}
      {e.details}
    {:else if session.isAdmin && e.details}
      {fromIp[0]}<span class="ip">{e.details}</span>{fromIp[1] ?? ""}
    {/if}
  </span>
</li>
