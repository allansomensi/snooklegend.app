<script lang="ts">
  import { Trash2, Users } from "@lucide/svelte";
  import { api, seg } from "#lib/api.ts";
  import { dialogs } from "#lib/dialogs.svelte.ts";
  import { locale } from "#lib/locale.svelte.ts";
  import { useRefresh } from "#lib/query.svelte.ts";
  import { attempt } from "#lib/toasts.svelte.ts";
  import type { Seek } from "#lib/types.ts";
  import Badge from "#lib/ui/Badge.svelte";
  import Btn from "#lib/ui/Btn.svelte";
  import Card from "#lib/ui/Card.svelte";
  import CardHead from "#lib/ui/CardHead.svelte";
  import DataTable from "#lib/ui/DataTable.svelte";
  import Empty from "#lib/ui/Empty.svelte";
  import PersonLink from "#lib/ui/PersonLink.svelte";
  import TimeAgo from "#lib/ui/TimeAgo.svelte";

  /** The players' "looking for a game" notes, up while they are online. */
  let { notes }: { notes: Seek[] } = $props();

  const { t, tf } = locale;
  const refresh = useRefresh();

  async function remove(n: Seek) {
    const ok = await dialogs.confirm({ title: tf("Remove {name}'s note?", { name: n.username }), confirm: t("Remove") });
    if (ok && (await attempt(() => api("/seeks/" + seg(n.username), { method: "DELETE" }), t("Removed.")))) void refresh();
  }
</script>

<Card>
  <CardHead title={t("Looking for a game")} sub={t("Players' notes, up while they are online")} icon={Users} />
  {#if notes.length}
    <DataTable headers={[t("Player"), t("Note"), t("Game"), t("Posted"), ""]}>
      {#each notes as n (n.username)}
        <tr>
          <td><PersonLink name={n.username} /></td>
          <td class="wrap">{#if n.text}{n.text}{:else}<span class="faint">{t("(no message)")}</span>{/if}</td>
          <td>{#if n.rated}<Badge kind="accent">{t("Rated")}</Badge>{:else}<Badge>{t("Casual")}</Badge>{/if}</td>
          <td class="nowrap"><TimeAgo at={n.at} /></td>
          <td class="actions-cell">
            <Btn label={t("Remove")} kind="sm ghost" icon={Trash2} onclick={() => void remove(n)} />
          </td>
        </tr>
      {/each}
    </DataTable>
  {:else}
    <Empty icon={Users} title={t("Nobody is looking for a game")} text={t("Players online can put up a note asking for a game; it shows here.")} compact />
  {/if}
</Card>
