<script lang="ts">
  import { FileText } from "@lucide/svelte";
  import SettingsView from "#lib/components/settings/SettingsView.svelte";
  import { locale } from "#lib/locale.svelte.ts";
  import { apiQuery } from "#lib/query.svelte.ts";
  import "#lib/styles/modes.css";
  import "#lib/styles/ops.css";
  import type { Setting } from "#lib/types.ts";
  import Loaded from "#lib/ui/Loaded.svelte";
  import PageHead from "#lib/ui/PageHead.svelte";
  import Updated from "#lib/ui/Updated.svelte";
  import { updatedAt } from "#lib/updated.ts";

  /** The server's settings, changed without a restart (administrators):
   * a value set here wins over the environment until it is reset. */
  const { t } = locale;
  const q = apiQuery<{ settings: Setting[]; now: number }>(() => "/settings");
</script>

<div>
  <PageHead title={t("Live settings")} sub={t("Applied at once, without a restart · a value set here wins over the environment until it is reset")}>
    {#if q.data}<Updated at={updatedAt(q)} onRefresh={() => void q.refetch()} />{/if}
    <a class="btn" href="/audit?action=setting">
      <FileText class="icon" aria-hidden="true" />
      {t("Changes in the audit log")}
    </a>
  </PageHead>
  <Loaded queries={[q]}>
    {#snippet children([d])}<SettingsView settings={d.settings} />{/snippet}
  </Loaded>
</div>
