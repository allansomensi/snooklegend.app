<script lang="ts">
  import { Check, CheckCheck, Clock, EyeOff } from "@lucide/svelte";
  import { isRead } from "#lib/inbox.ts";
  import { locale } from "#lib/locale.svelte.ts";
  import type { Notification } from "#lib/types.ts";
  import Badge from "#lib/ui/Badge.svelte";

  /** Whether the player read it, confirmed it, or took it out. */
  let { n }: { n: Notification } = $props();
  const { t, tf, ago, fmtDate } = locale;
</script>

{#if n.deleted_at}
  <Badge icon={EyeOff} title={fmtDate(n.deleted_at)}>{tf("taken out of the inbox {when}", { when: ago(n.deleted_at) })}</Badge>
{:else if isRead(n)}
  <Badge kind="success" icon={n.important ? CheckCheck : Check} title={fmtDate(n.read_at)}>
    {n.important ? tf("confirmed {when}", { when: ago(n.read_at) }) : tf("read {when}", { when: ago(n.read_at) })}
  </Badge>
{:else}
  <Badge kind={n.important ? "warning" : ""} icon={Clock}>{n.important ? t("not confirmed yet") : t("not read yet")}</Badge>
{/if}
