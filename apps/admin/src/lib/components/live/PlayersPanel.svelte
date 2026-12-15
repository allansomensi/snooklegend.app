<script lang="ts" module>
  import type { Activity } from "./live-data.ts";

  const PAGE = 50;
  type Filter = "all" | Activity;
  const FILTERS: Filter[] = ["all", "playing", "looking", "lounge"];
  const isFilter = (s: string): s is Filter => (FILTERS as string[]).includes(s);
</script>

<script lang="ts">
  import { ChevronLeft, ChevronRight, Info, Network, Search, Star, TriangleAlert, Users } from "@lucide/svelte";
  import { goto } from "$app/navigation";
  import PlatformBadge from "#lib/components/platform/PlatformBadge.svelte";
  import { locale } from "#lib/locale.svelte.ts";
  import { DebouncedParam, param, setParams } from "#lib/params.svelte.ts";
  import { platformName } from "#lib/platform.ts";
  import { recordOf } from "#lib/rules.ts";
  import { session } from "#lib/session.svelte.ts";
  import type { ClientInfo, Live } from "#lib/types.ts";
  import Avatar from "#lib/ui/Avatar.svelte";
  import Badge from "#lib/ui/Badge.svelte";
  import Btn from "#lib/ui/Btn.svelte";
  import Card from "#lib/ui/Card.svelte";
  import { clickable } from "#lib/ui/clickable.ts";
  import Country from "#lib/ui/Country.svelte";
  import DataTable from "#lib/ui/DataTable.svelte";
  import Empty from "#lib/ui/Empty.svelte";
  import Level from "#lib/ui/Level.svelte";
  import RoleBadge from "#lib/ui/RoleBadge.svelte";
  import RulesBadge from "#lib/ui/RulesBadge.svelte";
  import Segmented from "#lib/ui/Segmented.svelte";
  import { playerHref } from "#lib/words.ts";
  import Doing from "./Doing.svelte";
  import { activityOf, oneAddress, sharedWith } from "./live-data.ts";

  /** Everyone online: what they are doing, their rules and rating, what their
   * game runs on, and (administrators) the address they connect from. The
   * filters live in the address, so the refresh every 10 seconds keeps them. */
  let { d }: { d: Live } = $props();

  const { t, tf, tn, fmtNum } = locale;
  const who = new DebouncedParam("who", 150);
  const admin = $derived(session.isAdmin);
  const status: Filter = $derived.by(() => {
    const raw = param("status", "all");
    return isFilter(raw) ? raw : "all";
  });
  const onlyShared = $derived(param("shared") === "1");

  const players = $derived(d.players);
  // Everyone from one address (a proxy): no group is worth a mark.
  const one = $derived(oneAddress(d));
  const shared = $derived(sharedWith(d));
  const groups = $derived(one ? [] : d.shared_addresses || []);
  const ips: Record<string, string> = $derived(admin ? d.addresses || {} : {});

  const counts = $derived.by(() => {
    const c: Record<Filter, number> = { all: players.length, playing: 0, looking: 0, lounge: 0 };
    for (const p of players) c[activityOf(p)]++;
    return c;
  });

  const s = $derived(who.value.trim().toLowerCase());
  const rows = $derived.by(() => {
    const list = players.filter(
      (p) =>
        (!s || p.username.toLowerCase().includes(s) || (admin && (ips[p.username] || "").toLowerCase().includes(s))) &&
        (status === "all" || activityOf(p) === status) &&
        (!onlyShared || shared.has(p.username)),
    );
    // Those of one address together when that is what is asked.
    if (onlyShared) {
      const group = (n: string) => groups.findIndex((g) => g.includes(n));
      list.sort((a, b) => group(a.username) - group(b.username) || a.username.localeCompare(b.username));
    }
    return list;
  });
  const pages = $derived(Math.max(1, Math.ceil(rows.length / PAGE)));
  const page = $derived(Math.min(pages, Math.max(1, Number(param("page", "1")) || 1)));
  const shown = $derived(rows.slice((page - 1) * PAGE, page * PAGE));
  const filtered = $derived(!!s || status !== "all" || onlyShared);
  const clear = () => setParams({ who: null, status: null, shared: null, page: null });
</script>

<!-- The mark by a player online from the same address as others, for a
     moderator (who is not shown addresses): the other names in its tip. -->
{#snippet sharedBadge(others: string[])}
  {@const tip = tf("Online from the same IP address as {names}", { names: others.join(", ") })}
  <span class="live-flag-inline" title={tip}>
    <Badge kind="warning" icon={Network}>{t("Shared address")}</Badge>
    <span class="sr-only">{tip}</span>
  </span>
{/snippet}

<!-- What the game runs on: a badge when the server knows, a quiet word when not. -->
{#snippet platform(client: ClientInfo | undefined)}
  {#if !client || client.platform === "unknown"}
    <span class="faint">{platformName("unknown")}</span>
  {:else}
    <PlatformBadge {client} short />
  {/if}
{/snippet}

<!-- The address a player connects from (administrators): highlighted when
     other players online share it; it opens the accounts made from it. -->
{#snippet address(ip: string | undefined, others: string[] | undefined)}
  {#if !ip}
    <span class="faint">—</span>
  {:else if others}
    {@const tip = tf("Online from the same IP address as {names}", { names: others.join(", ") }) + " · " + tf("Accounts from {ip}", { ip })}
    <a class="live-ip shared" href={"/players?q=" + encodeURIComponent(ip)} onclick={(e) => e.stopPropagation()} title={tip}>
      <Network class="icon" aria-hidden="true" />
      <span class="ip">{ip}</span>
      <span class="sr-only">{tip}</span>
    </a>
  {:else}
    <a class="live-ip" href={"/players?q=" + encodeURIComponent(ip)} onclick={(e) => e.stopPropagation()} title={tf("Accounts from {ip}", { ip })}>
      <span class="ip">{ip}</span>
    </a>
  {/if}
{/snippet}

<Card class="live-players">
  <div class="live-toolbar">
    <label class="live-search">
      <Search class="icon" aria-hidden="true" />
      <span class="sr-only">{t("Filter")}</span>
      <input
        class="input"
        type="search"
        placeholder={admin ? t("Filter by name or IP address") : t("Filter by name")}
        value={who.value}
        oninput={(e) => who.set(e.currentTarget.value)}
        autocomplete="off"
        spellcheck={false}
      />
    </label>
    <Segmented
      name={t("What they are doing")}
      value={status}
      onChange={(v) => setParams({ status: v === "all" ? null : v, page: null })}
      options={[
        ["all", t("Everyone"), counts.all],
        ["playing", t("Playing"), counts.playing],
        ["looking", t("Looking for a game"), counts.looking],
        ["lounge", t("In the lounge"), counts.lounge],
      ]}
    />
    {#if groups.length || onlyShared}
      <button
        type="button"
        class={["chip live-shared-chip", onlyShared && "on"]}
        aria-pressed={onlyShared}
        onclick={() => setParams({ shared: onlyShared ? null : "1", page: null })}
        title={t("Players online from the same IP address as someone else")}
      >
        <Network class="icon" aria-hidden="true" />
        {t("Shared address")}
        <span class="live-chip-count num">{fmtNum(shared.size)}</span>
      </button>
    {/if}
  </div>

  {#if !players.length}
    <Empty icon={Users} title={t("Nobody online")} text={t("Players appear here as soon as they connect.")} />
  {:else if !rows.length}
    <Empty icon={Users} title={t("No players found")} text={t("Try another name, or another filter.")} />
    {#if filtered}
      <div class="live-empty-action">
        <Btn label={t("Clear the filters")} kind="sm" onclick={clear} />
      </div>
    {/if}
  {:else}
    <DataTable
      class="live-ptable"
      headers={[
        t("Player"),
        t("Doing"),
        t("Rules"),
        { label: t("Rating"), cls: "num" },
        { label: t("Level"), cls: "num" },
        t("Profile country"),
        t("Plays on"),
        ...(admin ? [t("IP address")] : []),
      ]}
    >
      {#each shown as p (p.username)}
        {@const others = shared.get(p.username)}
        {@const rec = recordOf(p, p.rules)}
        <tr class="click" {...clickable(() => void goto(playerHref(p.username)))}>
          <td>
            <span class="person">
              <Avatar name={p.username} code={p.avatar} />
              <span class="person-name">
                <b class="ellipsis live-pname" title={p.username}>{p.username}</b>
                <span class="badges">
                  {#if p.role && p.role !== "player"}<RoleBadge role={p.role} />{/if}
                  {#if p.vip}<Badge kind="accent" icon={Star}>VIP</Badge>{/if}
                  {#if p.guest}<Badge>{t("Guest")}</Badge>{/if}
                  {#if others && !admin}{@render sharedBadge(others)}{/if}
                </span>
              </span>
            </span>
          </td>
          <td><Doing {p} /></td>
          <td><RulesBadge rules={p.rules} /></td>
          <td class="num">
            {#if p.guest}
              <span class="faint">—</span>
            {:else}
              <span class={rec.games ? "" : "faint"} title={tn(rec.games, "{n} rated game", "{n} rated games")}>{fmtNum(rec.rating)}</span>
            {/if}
          </td>
          <td class="num"><Level u={p} /></td>
          <td><Country code={p.country} /></td>
          <td>{@render platform(d.clients?.[p.username])}</td>
          {#if admin}<td>{@render address(ips[p.username], others)}</td>{/if}
        </tr>
      {/each}
    </DataTable>
  {/if}

  {#if pages > 1}
    <div class="pager">
      <span class="num">{tf("{from}–{to} of {total}", { from: fmtNum((page - 1) * PAGE + 1), to: fmtNum(Math.min(rows.length, page * PAGE)), total: fmtNum(rows.length) })}</span>
      <span class="row">
        <Btn label={t("Previous")} kind="sm" icon={ChevronLeft} iconOnly disabled={page <= 1} onclick={() => setParams({ page: page - 1 > 1 ? page - 1 : null })} />
        <span class="num">{tf("Page {n} of {total}", { n: fmtNum(page), total: fmtNum(pages) })}</span>
        <Btn label={t("Next")} kind="sm" icon={ChevronRight} iconOnly disabled={page >= pages} onclick={() => setParams({ page: page + 1 })} />
      </span>
    </div>
  {/if}

  {#if players.length && admin && one}
    <p class="live-note warn">
      <TriangleAlert class="icon" aria-hidden="true" />
      <span>{t("Every player comes from one address: set SNOOK_LEGEND_CLIENT_IP_HEADER")}</span>
    </p>
  {:else if players.length && (admin || groups.length)}
    <p class="live-note">
      <Info class="icon" aria-hidden="true" />
      <span>
        {admin
          ? t("An address shared by more than one player online is highlighted: open it to see the accounts made from it. No place is ever worked out from an address.")
          : t("“Shared address”: online from the same IP address as another player. The addresses are shown to administrators only.")}
      </span>
    </p>
  {/if}
</Card>
