<script lang="ts">
  import { Activity, CircleStop, Eye, Network, Trophy, Users } from "@lucide/svelte";
  import { playerActions } from "#lib/components/player/actions.svelte.ts";
  import { locale } from "#lib/locale.svelte.ts";
  import { useRefresh } from "#lib/query.svelte.ts";
  import { recordOf } from "#lib/rules.ts";
  import { session } from "#lib/session.svelte.ts";
  import type { Live, LivePlayer, Room } from "#lib/types.ts";
  import Badge from "#lib/ui/Badge.svelte";
  import Btn from "#lib/ui/Btn.svelte";
  import Card from "#lib/ui/Card.svelte";
  import CardHead from "#lib/ui/CardHead.svelte";
  import DataTable from "#lib/ui/DataTable.svelte";
  import Empty from "#lib/ui/Empty.svelte";
  import PersonLink from "#lib/ui/PersonLink.svelte";
  import RulesBadge from "#lib/ui/RulesBadge.svelte";
  import { viewer } from "#lib/viewer.svelte.ts";
  import { sameAddress, sharedWith, sortedRooms } from "./live-data.ts";

  /** The games on the server: who plays whom, under which rules, how far
   * they are; "Watch" opens the replay viewer, and an administrator can end a
   * game that is stuck. Both players online from one address are flagged. */
  let { d, onPlayers }: { d: Live; onPlayers: () => void } = $props();

  const { t, tf, tn, fmtNum } = locale;
  const actions = playerActions();
  const refresh = useRefresh();
  const admin = $derived(session.isAdmin);
  const shared = $derived(sharedWith(d));
  const byName = $derived(new Map(d.players.map((p) => [p.username, p])));
  const rooms = $derived(sortedRooms(d.rooms));
  const playing = $derived(rooms.filter((r) => !r.finished).length);
  const flagged = $derived(rooms.filter((r) => !r.finished && sameAddress(shared, r)).length);
  const sub = $derived(
    [
      tn(playing, "{n} game being played", "{n} games being played"),
      rooms.length > playing ? tn(rooms.length - playing, "{n} game just finished", "{n} games just finished") : null,
    ]
      .filter(Boolean)
      .join(" · "),
  );
  const sameWords = $derived(t("Both players are connected from the same IP address: it could be one person with two accounts, or two people in the same home."));
</script>

<!-- One of the two players: their picture, name and rating under the
     game's rules. The first ends with "vs", so that when the second goes to
     the next line both pictures stay one under the other. -->
{#snippet side(r: Room, k: 0 | 1, p: LivePlayer | undefined)}
  <span class="live-side">
    <PersonLink name={r.players[k]} code={p?.avatar} />
    {#if p && !p.guest}<span class="num faint live-side-rating">{fmtNum(recordOf(p, r.rules).rating)}</span>{/if}
    {#if !k}<span class="live-vs-sep">{t("vs")}</span>{/if}
  </span>
{/snippet}

<!-- The warning on a game whose two players are online from one address
     (the address itself for administrators only). -->
{#snippet sameAddressFlag(ip: string | undefined)}
  {@const why = ip ? tf("Both players are connected from {ip}: it could be one person with two accounts, or two people in the same home.", { ip }) : sameWords}
  <span class="live-flag" title={why}>
    <Badge kind="warning" icon={Network}>{t("Same IP address")}</Badge>
    <span class="sr-only">{why}</span>
  </span>
{/snippet}

{#snippet actionsHead()}<span class="sr-only">{t("Actions")}</span>{/snippet}

{#if !rooms.length}
  <Card>
    <Empty icon={Activity} title={t("No games right now")} text={t("Games appear here as soon as they start.")} />
    {#if d.players.length}
      <div class="live-empty-action">
        <Btn label={t("See who is online")} kind="sm" icon={Users} onclick={onPlayers} />
      </div>
    {/if}
  </Card>
{:else}
  <Card>
    <CardHead title={t("Games in progress")} {sub} icon={Activity}>
      {#if flagged}
        <Badge kind="warning" icon={Network} title={sameWords}>
          {tn(flagged, "{n} game between players on one IP address", "{n} games between players on one IP address")}
        </Badge>
      {/if}
    </CardHead>
    <DataTable
      lead={2}
      class="live-gtable"
      headers={[
        { label: "#", cls: "live-id" },
        t("Players"),
        t("Game"),
        { label: t("Shots"), cls: "num" },
        t("State"),
        { label: actionsHead, text: "" },
      ]}
    >
      {#each rooms as r (r.id)}
        {@const same = sameAddress(shared, r)}
        <tr class={[r.finished && "dim", same && !r.finished && "live-row-warn"]}>
          <td class="mono faint live-id hide-xs">#{r.id}</td>
          <td>
            <div class="live-vs">
              {@render side(r, 0, byName.get(r.players[0]))}
              {@render side(r, 1, byName.get(r.players[1]))}
            </div>
            {#if same}{@render sameAddressFlag(admin ? d.addresses?.[r.players[0]] : undefined)}{/if}
          </td>
          <td>
            <span class="badges">
              <RulesBadge rules={r.rules} />
              {#if r.rated}<Badge kind="accent">{t("Rated")}</Badge>{:else}<Badge>{t("Casual")}</Badge>{/if}
              {#if r.tournament}<Badge kind="info" icon={Trophy}>{t("Tournament")}</Badge>{/if}
            </span>
          </td>
          <td class="num">{fmtNum(r.shots)}</td>
          <td>
            {#if r.finished}<Badge>{t("Finished")}</Badge>{:else}<Badge kind="success dot">{t("Playing")}</Badge>{/if}
            <span class="mono faint live-id-xs">#{r.id}</span>
          </td>
          <td class="actions-cell">
            <span class="row">
              <Btn label={t("Watch")} kind="sm" icon={Eye} onclick={() => viewer.open("/live/" + r.id + "/view")} />
              {#if admin && !r.finished}
                <Btn
                  label={t("End a stuck game")}
                  kind="sm"
                  icon={CircleStop}
                  iconOnly
                  class="live-end"
                  onclick={() => actions.endLive({ id: r.id, players: r.players }, !!r.tournament, () => void refresh())}
                />
              {/if}
            </span>
          </td>
        </tr>
      {/each}
    </DataTable>
  </Card>
{/if}
