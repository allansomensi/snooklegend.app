<script lang="ts">
  import { Activity, Trophy, Users, UsersRound } from "@lucide/svelte";
  import GamesPanel from "#lib/components/live/GamesPanel.svelte";
  import { sortedTournaments } from "#lib/components/live/live-data.ts";
  import PlayersPanel from "#lib/components/live/PlayersPanel.svelte";
  import Summary from "#lib/components/live/Summary.svelte";
  import TournamentCard from "#lib/components/live/TournamentCard.svelte";
  import { locale } from "#lib/locale.svelte.ts";
  import { param, setParams } from "#lib/params.svelte.ts";
  import { apiQuery } from "#lib/query.svelte.ts";
  import "#lib/styles/live.css";
  import type { Live, System } from "#lib/types.ts";
  import Card from "#lib/ui/Card.svelte";
  import Empty from "#lib/ui/Empty.svelte";
  import Loaded from "#lib/ui/Loaded.svelte";
  import PageHead from "#lib/ui/PageHead.svelte";
  import Tabs from "#lib/ui/Tabs.svelte";
  import Updated from "#lib/ui/Updated.svelte";
  import { updatedAt } from "#lib/updated.ts";

  /**
   * What happens on the server right now, refreshed every 10 seconds: the
   * figures at the top (each one opens its list), then the games being
   * played, the players online or the tournaments (?tab=).
   */
  const { t } = locale;
  const tab = $derived(param("tab", "games"));
  const live = apiQuery<Live>(() => "/live", () => ({ refetchInterval: 10_000 }));
  const system = apiQuery<System>(() => "/system", () => ({ refetchInterval: 10_000 }));
</script>

<Loaded queries={[live, system]}>
  {#snippet children([d, s])}
    <div class="live-page">
      <PageHead title={t("Live")} sub={t("What happens on the server right now · refreshes every 10 seconds")}>
        <Updated at={updatedAt(live, system)} live onRefresh={() => { void live.refetch(); void system.refetch(); }} />
        <a class="btn" href="/doubles"><UsersRound class="icon" aria-hidden="true" />{t("Doubles")}</a>
      </PageHead>

      <Summary {d} {s} />

      <div class="section">
        <Tabs
          current={tab}
          onChange={(id) => setParams({ tab: id === "games" ? null : id, status: null, shared: null, who: null, page: null })}
          items={[
            { id: "games", label: t("Games"), icon: Activity, count: d.rooms.filter((r) => !r.finished).length },
            { id: "players", label: t("Players online"), icon: Users, count: d.players.length },
            { id: "tournaments", label: t("Tournaments"), icon: Trophy, count: d.tournaments.length },
          ]}
        />
        {#if tab === "players"}
          <PlayersPanel {d} />
        {:else if tab === "tournaments"}
          {#if d.tournaments.length}
            <div class="stack">
              {#each sortedTournaments(d.tournaments) as tm (tm.id)}<TournamentCard {tm} />{/each}
            </div>
          {:else}
            <Card><Empty icon={Trophy} title={t("No tournaments now")} text={t("Tournaments being played or signing up show up here, with their brackets.")} /></Card>
          {/if}
        {:else}
          <GamesPanel {d} onPlayers={() => setParams({ tab: "players" })} />
        {/if}
      </div>
    </div>
  {/snippet}
</Loaded>
