<script lang="ts" module>
  import { msg } from "#lib/i18n/index.ts";

  const FILTERS: [string, string][] = [
    ["all", msg("All")], ["online", msg("Online")], ["staff", msg("Staff")], ["banned", msg("Banned")], ["muted", msg("Muted")], ["deleted", msg("Deleted")],
  ];
  const SORTS: [string, string][] = [
    ["newest", msg("Newest accounts")], ["last_seen", msg("Seen most recently")], ["rating-brazilian", msg("Highest rating, Brazilian rules")],
    ["rating-official", msg("Highest rating, official rules")], ["name", msg("Name")],
  ];
</script>

<script lang="ts">
  import { ChevronLeft, ChevronRight, Copy, Network, Search, Users, X } from "@lucide/svelte";
  import { keepPreviousData } from "@tanstack/svelte-query";
  import { goto } from "$app/navigation";
  import { copy } from "#lib/components/player/copy.ts";
  import Rich from "#lib/components/player/Rich.svelte";
  import { isIp } from "#lib/format.ts";
  import { locale } from "#lib/locale.svelte.ts";
  import { DebouncedParam, param, setParams } from "#lib/params.svelte.ts";
  import { apiQuery } from "#lib/query.svelte.ts";
  import { RULES, recordOf } from "#lib/rules.ts";
  import { session } from "#lib/session.svelte.ts";
  import "#lib/styles/players.css";
  import type { RulesId, UserRow, UsersPage } from "#lib/types.ts";
  import Avatar from "#lib/ui/Avatar.svelte";
  import Badge from "#lib/ui/Badge.svelte";
  import Btn from "#lib/ui/Btn.svelte";
  import Card from "#lib/ui/Card.svelte";
  import { clickable } from "#lib/ui/clickable.ts";
  import Country from "#lib/ui/Country.svelte";
  import DataTable, { type Header } from "#lib/ui/DataTable.svelte";
  import Empty from "#lib/ui/Empty.svelte";
  import Level from "#lib/ui/Level.svelte";
  import Loaded from "#lib/ui/Loaded.svelte";
  import PageHead from "#lib/ui/PageHead.svelte";
  import RulesMark from "#lib/ui/RulesMark.svelte";
  import Segmented from "#lib/ui/Segmented.svelte";
  import TimeAgo from "#lib/ui/TimeAgo.svelte";
  import UserBadges from "#lib/ui/UserBadges.svelte";
  import { playerHref, rulesName, rulesShort } from "#lib/words.ts";

  /** Every account: found by its name (and, for administrators, its
   * recovery e-mail or an address it used), filtered and sorted, a page at
   * a time. */

  const { t, tf, tn, fmtNum, fmtPct, fmtDateOnly, ago } = locale;
  const admin = $derived(session.isAdmin);
  const search = new DebouncedParam("q", 350);
  const q = $derived(param("q"));
  const filter = $derived(param("filter", "all"));
  const sort = $derived(param("sort", "newest"));
  const pageNo = $derived(Math.max(0, Number(param("page")) || 0));
  // An address finds every account made from it or connected from it now:
  // the server leaves the filter and the order out then.
  const ip = $derived(admin && isIp(q));
  const users = apiQuery<UsersPage>(
    () => "/users?" + new URLSearchParams({ q, filter, sort, page: String(pageNo) }),
    () => ({ placeholderData: keepPreviousData }),
  );
  const headers = $derived<Header[]>([
    t("Player"),
    { label: t("Level"), cls: "num" },
    t("Profile country"),
    ...RULES.map((r): Header => ({ label: r === "official" ? officialHead : brazilianHead, text: rulesShort(r), cls: "num" })),
    { label: t("Rated games"), cls: "num" },
    t("Last seen"),
    t("Joined"),
  ]);
</script>

{#snippet rulesHead(r: RulesId)}<span class="th-rules"><RulesMark rules={r} />{rulesShort(r)}</span>{/snippet}
{#snippet brazilianHead()}{@render rulesHead("brazilian")}{/snippet}
{#snippet officialHead()}{@render rulesHead("official")}{/snippet}

<!-- A rating under one of the rules and its tier (faint when they never
     played those rules rated); the record as a tip. -->
{#snippet ratingCell(u: UserRow, r: RulesId)}
  {@const x = recordOf(u, r)}
  {@const tip = x.games
    ? rulesName(r) + " · " + tn(x.games, "{n} rated game", "{n} rated games") + " · " + tf("{wins} wins · {rate}", { wins: fmtNum(x.wins), rate: fmtPct((x.wins * 100) / x.games, 0) })
    : rulesName(r) + " · " + t("not played yet")}
  <td class={["num pl-rating", !x.games && "unplayed"]} title={tip}>
    <b>{fmtNum(x.rating)}</b>
    <span class="pl-tier">{x.games ? t(x.tier) || "—" : t("not played yet")}</span>
  </td>
{/snippet}

<!-- Their rated games, both rules together (each in the tip). -->
{#snippet gamesCell(u: UserRow)}
  {@const b = recordOf(u, "brazilian").games}
  {@const o = recordOf(u, "official").games}
  <td class={["num hide-xs", !(b + o) && "faint"]} title={tf("{brazilian} Brazilian · {official} official", { brazilian: fmtNum(b), official: fmtNum(o) })}>
    {fmtNum(b + o)}
  </td>
{/snippet}

<div>
  <PageHead
    title={t("Players")}
    sub={admin
      ? t("Every account. Find one by its name, its recovery e-mail or an IP address it used; filter and sort the list.")
      : t("Every account. Find one by its name; filter and sort the list.")}
  />
  <div class="toolbar pl-toolbar">
    <label class="pl-search">
      <Search class="icon" aria-hidden="true" />
      <input class="input" type="search" placeholder={admin ? t("Name, e-mail or IP address") : t("Name")} aria-label={t("Search players")}
        value={search.value} oninput={(e) => search.set(e.currentTarget.value)} spellcheck={false} autocomplete="off" />
    </label>
    <fieldset class="pl-filters" disabled={ip}>
      {#if ip}<legend class="sr-only">{t("the filter and the order don't apply")}</legend>{/if}
      <Segmented options={FILTERS.map(([v, l]): [string, string] => [v, t(l)])} value={filter} onChange={(v) => void setParams({ filter: v === "all" ? null : v, page: null })}
        name={t("Filter")} />
      <select class="select pl-sort" aria-label={t("Order")} value={sort}
        onchange={(e) => void setParams({ sort: e.currentTarget.value === "newest" ? null : e.currentTarget.value, page: null })}>
        {#each SORTS as [v, l] (v)}<option value={v}>{t(l)}</option>{/each}
      </select>
    </fieldset>
  </div>
  <Loaded queries={[users]}>
    {#snippet children([d])}
      {@const pages = Math.max(1, Math.ceil(d.total / d.per_page))}
      {@const from = d.total ? pageNo * d.per_page + 1 : 0}
      {@const to = Math.min(d.total, (pageNo + 1) * d.per_page)}
      {@const range = tf("{from}–{to} of {total}", { from: fmtNum(from), to: fmtNum(to), total: fmtNum(d.total) })}
      {@const pageOf = tf("Page {n} of {total}", { n: pageNo + 1, total: pages })}
      <Card class={["pl-list", users.isPlaceholderData && "is-stale"]}>
        <div class="pl-results" aria-live="polite">
          {#if ip}
            {#snippet address()}<span class="ip">{q}</span>{/snippet}
            <span class="pl-results-ip">
              <span class="pl-results-icon" aria-hidden="true"><Network class="icon" /></span>
              <span>
                <b><Rich text={t("Accounts made from {ip} or connected from it now")} parts={{ ip: address }} /></b>
                <span class="faint">
                  {tn(d.total, "{n} account", "{n} accounts")}{q.includes(":") ? " · " + t("its whole /64 network") : ""}{" · " + t("the filter and the order don't apply")}
                </span>
              </span>
            </span>
          {:else}
            <b class="pl-count">
              {q ? tn(d.total, "{n} account matches “{q}”", "{n} accounts match “{q}”").replace("{q}", () => q) : tn(d.total, "{n} account", "{n} accounts")}
            </b>
          {/if}
          <span class="row">
            {#if d.total > d.per_page}<span class="faint num">{range}</span>{/if}
            {#if ip}
              <Btn label={t("Copy the address")} kind="sm ghost" icon={Copy} onclick={() => copy(q)} />
              <Btn label={t("Clear the search")} kind="sm ghost" icon={X} onclick={() => search.set("")} />
            {/if}
          </span>
        </div>
        {#if d.users.length}
          <DataTable {headers}>
            {#each d.users as u (u.id)}
              <tr class={["click", u.deleted_at && "pl-gone"]} {...clickable(() => void goto(playerHref(u.username)))}>
                <td>
                  <span class="person">
                    <Avatar name={u.username} code={u.avatar} />
                    <span class="person-name"><b class="name">{u.username}</b><UserBadges {u} online={false} /></span>
                  </span>
                </td>
                <td class="num"><Level {u} /></td>
                <td><Country code={u.country} /></td>
                {#each RULES as r (r)}{@render ratingCell(u, r)}{/each}
                {@render gamesCell(u)}
                <td class="nowrap">{#if u.online}<Badge kind="success dot">{t("Online now")}</Badge>{:else}<TimeAgo at={u.last_seen} />{/if}</td>
                <td class="nowrap hide-xs">
                  <time datetime={new Date(u.created_at * 1000).toISOString()} title={ago(u.created_at)}>{fmtDateOnly(u.created_at)}</time>
                </td>
              </tr>
            {/each}
          </DataTable>
        {:else if ip}
          <Empty icon={Network} title={t("No account from this address")} text={t("No account was made from it, and nobody is connected from it now.")} />
        {:else}
          <Empty icon={Users} title={t("No players found")}
            text={q ? t("Try another name, or another filter.") : filter !== "all" ? t("Nobody matches this filter.") : undefined} />
        {/if}
        {#if d.total > d.per_page}
          <nav class="pager" aria-label={pageOf}>
            <span class="num">{range}</span>
            <div class="row">
              <Btn label={t("Previous")} kind="sm" icon={ChevronLeft} disabled={pageNo === 0} onclick={() => void setParams({ page: pageNo - 1 || null })} />
              <span class="muted num">{pageOf}</span>
              <button type="button" class="btn sm" disabled={pageNo + 1 >= pages} onclick={() => void setParams({ page: pageNo + 1 })}>
                {t("Next")}
                <ChevronRight class="icon" aria-hidden="true" />
              </button>
            </div>
          </nav>
        {/if}
      </Card>
    {/snippet}
  </Loaded>
</div>
