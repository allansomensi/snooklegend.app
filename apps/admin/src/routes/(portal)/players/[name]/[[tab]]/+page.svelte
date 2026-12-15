<script lang="ts" module>
  import { Bell, Coins, History, ListTree, Package, Shield, Star, Target, Timer, Trophy, User, Users } from "@lucide/svelte";
  import Achievements from "#lib/components/player/Achievements.svelte";
  import Changes from "#lib/components/player/Changes.svelte";
  import Clock from "#lib/components/player/Clock.svelte";
  import Collection from "#lib/components/player/Collection.svelte";
  import Computer from "#lib/components/player/Computer.svelte";
  import Doubles from "#lib/components/player/Doubles.svelte";
  import Economy from "#lib/components/player/Economy.svelte";
  import Games from "#lib/components/player/Games.svelte";
  import Inbox from "#lib/components/player/Inbox.svelte";
  import Moderation from "#lib/components/player/Moderation.svelte";
  import Overview from "#lib/components/player/Overview.svelte";
  import Timeline from "#lib/components/player/Timeline.svelte";
  import { msg } from "#lib/i18n/index.ts";

  /** The tabs of a player's page, each with its address (`/players/ana/games`). */
  const TABS = [
    { id: "overview", label: msg("Overview"), icon: User, body: Overview },
    { id: "moderation", label: msg("Moderation"), icon: Shield, body: Moderation },
    { id: "inbox", label: msg("Inbox"), icon: Bell, body: Inbox },
    { id: "timeline", label: msg("Timeline"), icon: ListTree, body: Timeline },
    { id: "games", label: msg("Games"), icon: Trophy, body: Games },
    { id: "doubles", label: msg("Doubles"), icon: Users, body: Doubles },
    { id: "clock", label: msg("Against the clock"), icon: Timer, body: Clock },
    { id: "computer", label: msg("Against the computer"), icon: Target, body: Computer },
    { id: "economy", label: msg("Economy"), icon: Coins, body: Economy },
    { id: "collection", label: msg("Collection"), icon: Package, body: Collection },
    { id: "achievements", label: msg("Achievements"), icon: Star, body: Achievements },
    { id: "history", label: msg("Names & ratings"), icon: History, body: Changes },
  ] as const;
  type Tab = (typeof TABS)[number];
</script>

<script lang="ts">
  import { seg } from "#lib/api.ts";
  import Header from "#lib/components/player/Header.svelte";
  import { locale } from "#lib/locale.svelte.ts";
  import { parseDoublesRatings } from "#lib/modes.ts";
  import { apiQuery } from "#lib/query.svelte.ts";
  import "#lib/styles/players.css";
  import type { UserDetail } from "#lib/types.ts";
  import Loaded from "#lib/ui/Loaded.svelte";
  import Tabs from "#lib/ui/Tabs.svelte";
  import { playerHref } from "#lib/words.ts";
  import type { PageProps } from "./$types";

  /** A player's page: their card, then a tab of the rest (an address with
   * a tab this page doesn't have shows the overview). */
  let { params }: PageProps = $props();

  const { t } = locale;
  const tab: Tab = $derived(TABS.find((x) => x.id === params.tab) ?? TABS[0]);
  const detail = apiQuery<UserDetail>(() => "/users/" + seg(params.name));

  /** What a tab counts, shown beside its name (null: nothing). */
  function count(id: Tab["id"], d: UserDetail, waiting: number): number | null {
    switch (id) {
      case "moderation":
        return d.notes.length + d.reports.length;
      case "games":
        return d.history.length;
      case "doubles": {
        const doubles = parseDoublesRatings(d.doubles_ratings);
        return doubles.brazilian.games + doubles.official.games;
      }
      case "achievements":
        return d.achievements.length;
      case "inbox":
        return waiting;
      case "history":
        return (d.renames?.length || 0) + (d.rating_adjustments?.length || 0);
      default:
        return null;
    }
  }
</script>

<div>
  {#key params.name}
    <Loaded queries={[detail]}>
      {#snippet children([d])}
        {@const openReports = d.reports.filter((r) => r.status === 0).length}
        <!-- Important notifications they haven't confirmed yet show on the tab. -->
        {@const waiting = (d.notifications || []).filter((n) => n.important && !n.read_at && !n.deleted_at).length}
        <Header {d} />
        <div class="section pl-tabs">
          <Tabs
            current={tab.id}
            items={TABS.map((x) => ({
              id: x.id,
              label: t(x.label),
              icon: x.icon,
              count: count(x.id, d, waiting) || null,
              alert: (x.id === "moderation" && openReports > 0) || (x.id === "inbox" && waiting > 0),
              href: playerHref(d.user.username, x.id),
            }))}
          />
          <div role="tabpanel">
            <tab.body {d} />
          </div>
        </div>
      {/snippet}
    </Loaded>
  {/key}
</div>
