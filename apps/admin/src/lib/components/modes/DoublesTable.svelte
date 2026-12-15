<script lang="ts">
  import { ListOrdered, Undo2 } from "@lucide/svelte";
  import { gameEnd } from "#lib/games.ts";
  import { locale } from "#lib/locale.svelte.ts";
  import { sideOf } from "#lib/modes.ts";
  import { session } from "#lib/session.svelte.ts";
  import type { DoublesGame } from "#lib/types.ts";
  import Badge from "#lib/ui/Badge.svelte";
  import Btn from "#lib/ui/Btn.svelte";
  import DataTable from "#lib/ui/DataTable.svelte";
  import PersonLink from "#lib/ui/PersonLink.svelte";
  import RulesBadge from "#lib/ui/RulesBadge.svelte";
  import { modeActions } from "./actions.svelte.ts";
  import DoublesDelta from "./DoublesDelta.svelte";
  import DoublesStatus from "./DoublesStatus.svelte";
  import { doublesHref } from "./links.ts";
  import Team from "./Team.svelte";
  import "#lib/styles/modes.css";

  /** Stored doubles games; with `player`, seen from them (their partner,
   * the other team, won or lost, their change). */
  let { games, player }: { games: DoublesGame[]; player?: string | undefined } = $props();

  const { t, tf, fmtNum, fmtDate } = locale;
  const actions = modeActions();
  const SIDES = [0, 1] as const;
</script>

{#snippet actionsCell(g: DoublesGame)}
  <td class="actions-cell">
    <span class="row">
      <a class="btn sm ghost icon-only" href={doublesHref(g.id)} title={t("Open the game")} aria-label={tf("Open doubles game #{id}", { id: g.id })}>
        <ListOrdered class="icon" aria-hidden="true" />
      </a>
      {#if session.isAdmin && g.rated && !g.voided_at}
        <Btn label={t("Annul the game")} kind="sm ghost" icon={Undo2} iconOnly onclick={() => actions.voidDoubles(g)} />
      {/if}
    </span>
  </td>
{/snippet}

{#if player}
  <DataTable class="doubles" lead={4} headers={[t("When"), t("Rules"), t("Partner"), t("Opponents"), t("Result"), t("How it ended"), { label: t("Rating"), cls: "num" }, ""]}>
    {#each games as g (g.id)}
      {@const s = sideOf(g, player)}
      <tr>
        <td class="nowrap"><a href={doublesHref(g.id)}>{fmtDate(g.ended_at)}</a></td>
        <td><RulesBadge rules={g.rules} /></td>
        <td>{#if s}<PersonLink name={s.partner} />{:else}—{/if}</td>
        <td>{#if s}<Team team={s.opponents} />{:else}—{/if}</td>
        <td>
          {#if !s}—{:else if s.won}<Badge kind="success">{t("Won")}</Badge>{:else}<Badge kind="danger">{t("Lost")}</Badge>{/if}
        </td>
        <td>{gameEnd(g.reason)}</td>
        <td class="num">
          {#if g.rated && s}
            <span class="badges">
              <DoublesDelta n={s.delta} struck={!!g.voided_at} />
              {#if g.voided_at}<Badge kind="danger" icon={Undo2}>{t("Annulled")}</Badge>{/if}
            </span>
          {:else}
            <DoublesStatus {g} />
          {/if}
        </td>
        {@render actionsCell(g)}
      </tr>
    {/each}
  </DataTable>
{:else}
  <DataTable class="doubles" lead={4} headers={["#", t("When"), t("Rules"), t("Teams"), t("How it ended"), { label: t("Strokes"), cls: "num" }, t("Status"), ""]}>
    {#each games as g (g.id)}
      <tr>
        <td class="mono"><a href={doublesHref(g.id)}>{g.id}</a></td>
        <td class="nowrap">{fmtDate(g.ended_at)}</td>
        <td><RulesBadge rules={g.rules} /></td>
        <td>
          <div class="teams-cell">
            {#each SIDES as k (k)}
              <span class="row">
                <Team team={g.teams[k]} won={g.winner === k} />
                {#if g.rated}<span class="faint">{g.deltas[k].map((d) => (d > 0 ? "+" : "") + fmtNum(d)).join(" / ")}</span>{/if}
              </span>
            {/each}
          </div>
        </td>
        <td>{gameEnd(g.reason)}</td>
        <td class="num">{fmtNum(g.shots)}</td>
        <td>
          <span class="badges">
            <DoublesStatus {g} />
            {#if !g.replay}<Badge>{t("no replay")}</Badge>{/if}
          </span>
        </td>
        {@render actionsCell(g)}
      </tr>
    {/each}
  </DataTable>
{/if}
