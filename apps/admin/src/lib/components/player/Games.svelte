<script lang="ts">
  import { Download, ListOrdered, Play, Trophy, Undo2 } from "@lucide/svelte";
  import { downloadReplay } from "#lib/download.ts";
  import { gameEnd } from "#lib/games.ts";
  import { locale } from "#lib/locale.svelte.ts";
  import { RULES } from "#lib/rules.ts";
  import { session } from "#lib/session.svelte.ts";
  import { attempt } from "#lib/toasts.svelte.ts";
  import type { GameRow, RulesId, UserDetail } from "#lib/types.ts";
  import Badge from "#lib/ui/Badge.svelte";
  import Btn from "#lib/ui/Btn.svelte";
  import Card from "#lib/ui/Card.svelte";
  import CardHead from "#lib/ui/CardHead.svelte";
  import DataTable from "#lib/ui/DataTable.svelte";
  import Empty from "#lib/ui/Empty.svelte";
  import PersonLink from "#lib/ui/PersonLink.svelte";
  import RulesBadge from "#lib/ui/RulesBadge.svelte";
  import Segmented from "#lib/ui/Segmented.svelte";
  import { viewer } from "#lib/viewer.svelte.ts";
  import { rulesShort } from "#lib/words.ts";
  import { playerActions } from "./actions.svelte.ts";

  /** The player's latest games, under both rules or one. */
  let { d }: { d: UserDetail } = $props();

  type Only = "all" | RulesId;

  const { t, tn, fmtNum, fmtPct, fmtDate, ago } = locale;
  const actions = playerActions();
  let only = $state<Only>("all");
  const count = (r: RulesId) => d.history.filter((h) => h.rules === r).length;
  const list = $derived(d.history.filter((h) => only === "all" || h.rules === only));
  const options = $derived<[Only, string, number][]>([["all", t("All"), d.history.length], ...RULES.map((r): [Only, string, number] => [r, rulesShort(r), count(r)])]);
</script>

{#snippet delta(n: number)}
  <b class={["delta", n > 0 && "up", n < 0 && "down"]}>{(n > 0 ? "+" : "") + fmtNum(n)}</b>
{/snippet}

<!-- The games shown, in figures: won, rated, and the rating they moved. -->
{#snippet summary(list: GameRow[])}
  {@const won = list.filter((h) => h.won).length}
  {@const rated = list.filter((h) => h.rated)}
  <div class="pl-summary">
    <span><b>{fmtNum(list.length)}</b>{t("Games")}</span>
    <span><b>{fmtNum(won)}</b>{t("Wins")}<span class="faint">{fmtPct((won * 100) / list.length, 0)}</span></span>
    <span><b>{fmtNum(rated.length)}</b>{t("Rated")}</span>
    <span title={t("Rating won or lost in these games")}>
      {@render delta(rated.reduce((n, h) => n + h.delta, 0))}
      {t("Rating")}
    </span>
  </div>
{/snippet}

{#snippet gameLine(h: GameRow)}
  <tr>
    <td class="nowrap" title={ago(h.at)}>{fmtDate(h.at)}</td>
    <td><RulesBadge rules={h.rules} /></td>
    <td><PersonLink name={h.opponent} /></td>
    <td>{#if h.won}<Badge kind="success">{t("Won")}</Badge>{:else}<Badge kind="danger">{t("Lost")}</Badge>{/if}</td>
    <td>{gameEnd(h.reason)}</td>
    <td class="num">{#if h.rated}{@render delta(h.delta)}{:else}<Badge>{t("Casual")}</Badge>{/if}</td>
    <td class="num">{h.rated ? fmtNum(h.rating_after) : "—"}</td>
    <td class="actions-cell">
      <span class="row">
        {#if h.replay}
          <Btn label={t("Watch")} kind="sm" icon={Play} onclick={() => viewer.open("/replay/" + h.match_id + "/view")} />
          <Btn label={t("Download")} kind="sm ghost" icon={Download} iconOnly onclick={() => void attempt(() => downloadReplay(h.match_id))} />
        {:else}
          <span class="faint pl-noreplay">{t("no replay")}</span>
        {/if}
        <a class="btn sm ghost icon-only" href={"/matches/" + h.match_id} title={t("Shot by shot")} aria-label={t("Shot by shot")}>
          <ListOrdered class="icon" aria-hidden="true" />
        </a>
        {#if session.isAdmin && h.rated}
          <Btn label={t("Annul the game")} kind="sm ghost" icon={Undo2} iconOnly onclick={() => actions.voidMatch({ id: h.match_id, names: [d.user.username, h.opponent] })} />
        {/if}
      </span>
    </td>
  </tr>
{/snippet}

{#if !d.history.length}
  <Card>
    <CardHead title={t("Latest games")} icon={Trophy} />
    <Empty icon={Trophy} title={t("No games yet")} text={t("Their online games show up here.")} />
  </Card>
{:else}
  <Card>
    <CardHead title={t("Latest games")} sub={tn(d.history.length, "{n} game", "{n} games")} icon={Trophy}>
      <Segmented {options} value={only} onChange={(v) => (only = v)} name={t("Rules")} />
    </CardHead>
    {#if list.length}
      {@render summary(list)}
      <DataTable
        lead={3}
        class="pl-games"
        headers={[t("When"), t("Rules"), t("Opponent"), t("Result"), t("How it ended"), { label: t("Rating"), cls: "num" }, { label: t("After"), cls: "num" }, ""]}
      >
        {#each list as h (h.match_id)}{@render gameLine(h)}{/each}
      </DataTable>
    {:else}
      <Empty icon={Trophy} title={t("No games under these rules")} />
    {/if}
  </Card>
{/if}
