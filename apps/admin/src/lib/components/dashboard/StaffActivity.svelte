<script lang="ts">
  import { FileText } from "@lucide/svelte";
  import { locale } from "#lib/locale.svelte.ts";
  import type { AuditEntry } from "#lib/types.ts";
  import Card from "#lib/ui/Card.svelte";
  import CardHead from "#lib/ui/CardHead.svelte";
  import Empty from "#lib/ui/Empty.svelte";
  import AuditMini from "../AuditMini.svelte";

  /** The latest staff actions (sign-ins left out). */
  let { audit }: { audit: AuditEntry[] } = $props();
  const { t } = locale;
  const recent = $derived(audit.filter((e) => e.action !== "login").slice(0, 6));
</script>

<Card>
  <CardHead title={t("Staff activity")}><a class="btn sm ghost" href="/audit">{t("Audit log")}</a></CardHead>
  {#if recent.length}
    <div class="mini-list">{#each recent as e (e.id)}<AuditMini {e} />{/each}</div>
  {:else}
    <Empty compact icon={FileText} title={t("Nothing yet")} text={t("Every staff action is written here.")} />
  {/if}
</Card>
