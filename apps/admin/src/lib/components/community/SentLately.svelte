<script lang="ts">
  import { Megaphone } from "@lucide/svelte";
  import { locale } from "#lib/locale.svelte.ts";
  import type { AuditEntry } from "#lib/types.ts";
  import Btn from "#lib/ui/Btn.svelte";
  import Card from "#lib/ui/Card.svelte";
  import CardHead from "#lib/ui/CardHead.svelte";
  import TimeAgo from "#lib/ui/TimeAgo.svelte";

  /** The announcements sent lately (from the audit log), the newest first. */
  let { entries, onNew }: { entries: AuditEntry[]; onNew: () => void } = $props();

  const { t, tf } = locale;
</script>

<Card>
  <CardHead title={t("Announcements sent lately")} icon={Megaphone} />
  {#if entries.length}
    <div class="mini-list">
      {#each entries.slice(0, 6) as e (e.id)}
        <div class="mi ops-sent">
          <div class="mi-main">
            <span class="ops-sent-text">{e.details}</span>
            <span class="mi-sub">{tf("by {name}", { name: e.staff })} · <TimeAgo at={e.at} /></span>
          </div>
        </div>
      {/each}
    </div>
  {:else}
    <div class="empty-state compact ops-empty">
      <div class="empty-icon"><Megaphone class="icon" aria-hidden="true" /></div>
      <b>{t("No announcements yet")}</b>
      <span>{t("An announcement reaches everyone in the lounge at once.")}</span>
      <div class="ops-empty-action"><Btn label={t("Send an announcement")} kind="sm" icon={Megaphone} onclick={onNew} /></div>
    </div>
  {/if}
</Card>
