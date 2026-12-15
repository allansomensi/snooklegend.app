<script lang="ts">
  import { Globe, Pencil, Scale } from "@lucide/svelte";
  import { locale } from "#lib/locale.svelte.ts";
  import { session } from "#lib/session.svelte.ts";
  import type { UserDetail } from "#lib/types.ts";
  import Badge from "#lib/ui/Badge.svelte";
  import Btn from "#lib/ui/Btn.svelte";
  import Card from "#lib/ui/Card.svelte";
  import CardHead from "#lib/ui/CardHead.svelte";
  import Country from "#lib/ui/Country.svelte";
  import DataTable from "#lib/ui/DataTable.svelte";
  import Empty from "#lib/ui/Empty.svelte";
  import PersonLink from "#lib/ui/PersonLink.svelte";
  import RulesBadge from "#lib/ui/RulesBadge.svelte";
  import { playerActions } from "./actions.svelte.ts";

  /** Their names and countries over time, and the ratings put right by the
   * staff (or given back with a game annulled). */
  let { d }: { d: UserDetail } = $props();
  const { t, tn, fmtNum, fmtDate } = locale;
  const actions = playerActions();
  const u = $derived(d.user);
  const renames = $derived(d.renames || []);
  const adjustments = $derived(d.rating_adjustments || []);
  const isSelf = $derived(session.me?.username.toLowerCase() === u.username.toLowerCase());
</script>

<div class="stack">
  <Card>
    <CardHead title={t("Names and countries")} sub={t("Kept from 0.12 on; the player sees them on their profile")} icon={Pencil} />
    {#if renames.length}
      <DataTable headers={[t("When"), t("What changed"), t("Before"), t("After"), t("By")]}>
        {#each renames as c, k (k)}
          <tr>
            <td class="nowrap">{fmtDate(c.at)}</td>
            <td>
              {#if c.kind === "country"}<Badge kind="info" icon={Globe}>{t("Profile country")}</Badge>{:else}<Badge kind="accent" icon={Pencil}>{t("Name")}</Badge>{/if}
            </td>
            <td>{#if c.kind === "country"}<Country code={c.old} />{:else}<span class="mono">{c.old || "—"}</span>{/if}</td>
            <td>{#if c.kind === "country"}<Country code={c.new} />{:else}<b class="mono">{c.new}</b>{/if}</td>
            <td>{#if c.by}<PersonLink name={c.by} />{:else}<span class="faint">{t("the player")}</span>{/if}</td>
          </tr>
        {/each}
      </DataTable>
    {:else}
      <Empty icon={Pencil} title={t("No change of name or country")} text={t("Changes made by the player or the staff show up here.")} />
    {/if}
  </Card>
  <Card>
    <CardHead title={t("Rating adjustments")} sub={tn(adjustments.length, "{n} adjustment", "{n} adjustments")} icon={Scale}>
      {#if session.isAdmin && !isSelf && !u.deleted_at}
        <Btn label={t("Adjust the rating")} kind="sm" icon={Scale} onclick={() => actions.rating(u, d.history)} />
      {/if}
    </CardHead>
    {#if adjustments.length}
      <DataTable
        headers={[t("When"), t("Rules"), { label: t("Change"), cls: "num" }, { label: t("After"), cls: "num" }, t("Reason"), t("Game"), t("Staff")]}
      >
        {#each adjustments as a (a.id)}
          <tr>
            <td class="nowrap">{fmtDate(a.at)}</td>
            <td><RulesBadge rules={a.rules} /></td>
            <td class="num"><b class={["delta", a.delta > 0 && "up", a.delta < 0 && "down"]}>{(a.delta > 0 ? "+" : "") + fmtNum(a.delta)}</b></td>
            <td class="num">{fmtNum(a.rating_after)}</td>
            <td class="wrap">{a.reason}</td>
            <td>{#if a.match_id}<a class="mono" href={"/matches/" + a.match_id}>#{a.match_id}</a>{:else}<span class="faint">—</span>{/if}</td>
            <td>{#if a.staff}<PersonLink name={a.staff} />{:else}<span class="faint">—</span>{/if}</td>
          </tr>
        {/each}
      </DataTable>
    {:else}
      <Empty icon={Scale} title={t("No rating adjusted")} text={t("Ratings put right by the staff, and games annulled, show up here.")} />
    {/if}
  </Card>
</div>
