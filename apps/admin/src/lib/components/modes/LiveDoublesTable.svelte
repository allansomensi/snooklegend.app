<script lang="ts">
  import { Eye } from "@lucide/svelte";
  import { locale } from "#lib/locale.svelte.ts";
  import type { LiveDoubles } from "#lib/types.ts";
  import Badge from "#lib/ui/Badge.svelte";
  import Btn from "#lib/ui/Btn.svelte";
  import DataTable from "#lib/ui/DataTable.svelte";
  import RulesBadge from "#lib/ui/RulesBadge.svelte";
  import { viewer } from "#lib/viewer.svelte.ts";
  import Team from "./Team.svelte";
  import "#lib/styles/modes.css";

  /** The doubles games being played (or just over) in this server. */
  let { games }: { games: LiveDoubles[] } = $props();
  const { t, fmtNum } = locale;
</script>

<DataTable lead={3} headers={[t("Room"), t("Rules"), t("Teams"), { label: t("Strokes so far"), cls: "num" }, t("Status"), ""]}>
  {#each games as g (g.id)}
    <tr>
      <td class="mono">{g.id}</td>
      <td><RulesBadge rules={g.rules} /></td>
      <td>
        <div class="teams-cell">
          <Team team={g.teams[0]} />
          <Team team={g.teams[1]} />
        </div>
      </td>
      <td class="num">{fmtNum(g.shots)}</td>
      <td>
        <span class="badges">
          {#if g.finished}<Badge>{t("Just over")}</Badge>{:else}<Badge kind="success dot">{t("Playing")}</Badge>{/if}
          {#if g.rated}<Badge kind="accent">{t("Rated")}</Badge>{:else}<Badge>{t("Casual")}</Badge>{/if}
        </span>
      </td>
      <td class="actions-cell">
        <Btn label={g.finished ? t("Replay") : t("Watch")} kind="sm" icon={Eye} onclick={() => viewer.open("/live/" + g.id + "/view")} />
      </td>
    </tr>
  {/each}
</DataTable>
