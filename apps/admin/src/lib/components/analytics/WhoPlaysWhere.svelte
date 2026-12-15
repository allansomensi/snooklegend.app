<script lang="ts" module>
  import { CHANNELS, channelName, PLATFORMS, platformName } from "#lib/platform.ts";

  /** The platforms a game can say (every one but "unknown": such a game is not kept). */
  const KNOWN = PLATFORMS.filter((p) => p !== "unknown");
  /** Where the section starts (the command palette goes straight to it). */
  const WHO_ID = "who-plays-where";
</script>

<script lang="ts">
  import { MonitorSmartphone, PackagePlus, Search, ServerCog } from "@lucide/svelte";
  import { ApiError } from "#lib/api.ts";
  import { locale } from "#lib/locale.svelte.ts";
  import { DebouncedParam, param, setParams } from "#lib/params.svelte.ts";
  import { apiQuery } from "#lib/query.svelte.ts";
  import "#lib/styles/players.css";
  import type { PlatformPlayersPage } from "#lib/types.ts";
  import Card from "#lib/ui/Card.svelte";
  import Empty from "#lib/ui/Empty.svelte";
  import ErrorPage from "#lib/ui/ErrorPage.svelte";
  import Updated from "#lib/ui/Updated.svelte";
  import TabHead from "./TabHead.svelte";
  import WhoList, { SORTS } from "./WhoList.svelte";
  import WhoTotals from "./WhoTotals.svelte";

  /**
   * Who plays where: every account with each platform and way of installing
   * it has signed in with (not only the last), how many play in more than
   * one place, and on which platforms together. The search, the filters, the
   * order and the page are in the address. `settled`: what is above it on the
   * page has its height (an address that asks for this part goes to it then).
   */
  let { settled = true }: { settled?: boolean } = $props();

  const { t } = locale;
  const search = new DebouncedParam("q", 350);
  let section: HTMLElement | undefined = $state();
  let top: HTMLDivElement | undefined = $state();
  // An address that ends in #who-plays-where (the command palette's) shows
  // this part, once.
  let shown = false;
  $effect(() => {
    if (!settled || shown) return;
    shown = true;
    if (location.hash === "#" + WHO_ID) section?.scrollIntoView({ block: "start" });
  });

  const q = $derived(param("q"));
  const platform = $derived(KNOWN.find((p) => p === param("platform")) ?? "");
  const channel = $derived(CHANNELS.find((c) => c === param("channel")) ?? "");
  const multiPlatform = $derived(param("multi_platform") === "1");
  const multiChannel = $derived(param("multi_channel") === "1");
  const sort = $derived(SORTS.find(([v]) => v === param("sort"))?.[0] ?? "last_seen");
  const pageNo = $derived.by(() => {
    const asked = Math.floor(Number(param("page")));
    return Number.isFinite(asked) && asked > 0 ? asked : 0;
  });
  const path = $derived.by(() => {
    const params: Record<string, string> = { q, sort, page: String(pageNo) };
    if (platform) params.platform = platform;
    if (channel) params.channel = channel;
    if (multiPlatform) params.multi_platform = "1";
    if (multiChannel) params.multi_channel = "1";
    return "/analytics/platforms/players?" + new URLSearchParams(params);
  });
  const list = apiQuery<PlatformPlayersPage>(() => path, () => ({ placeholderData: (prev) => prev, refetchInterval: 60_000 }));
  const filtered = $derived(!!(platform || channel || multiPlatform || multiChannel));
  // A game server before 0.14.4 keeps only each account's last game.
  const older = $derived(list.data === undefined && list.error instanceof ApiError && list.error.status === 404);

  function clear() {
    search.set("");
    void setParams({ q: null, platform: null, channel: null, multi_platform: null, multi_channel: null, page: null });
  }

  function toPage(p: number) {
    void setParams({ page: p || null });
    // The next page from its top (the pager is at the list's foot).
    top?.scrollIntoView({ block: "start" });
  }
</script>

{#snippet title()}<span id={WHO_ID + "-title"}>{t("Who plays where")}</span>{/snippet}
{#snippet updated()}<Updated at={list.dataUpdatedAt} onRefresh={() => void list.refetch()} />{/snippet}

<section class="stack geo-who" id={WHO_ID} bind:this={section} aria-labelledby={WHO_ID + "-title"}>
  <TabHead {title} sub={t("Every platform and way of installing each account has signed in with, and who plays in more than one place")}
    children={list.data ? updated : undefined} />
  {#if older}
    <Card>
      <Empty icon={ServerCog} title={t("The game server doesn't keep this yet")}
        text={t("It comes with version 0.14.4 of the server: until then, only the platform each account signed in with last is known.")} />
    </Card>
  {:else}
    {#if list.data}
      <WhoTotals d={list.data} />
    {:else if !list.isError}
      <div class="kpis cols-4" aria-hidden="true">{#each [0, 1, 2, 3] as k (k)}<div class="skeleton block"></div>{/each}</div>
    {/if}
    <div class="toolbar pl-toolbar geo-who-toolbar" bind:this={top}>
      <label class="pl-search">
        <Search class="icon" aria-hidden="true" />
        <input class="input" type="search" placeholder={t("Name")} aria-label={t("Search players")}
          value={search.value} oninput={(e) => search.set(e.currentTarget.value)} spellcheck={false} autocomplete="off" />
      </label>
      <select class="select" aria-label={t("Platform")} value={platform} onchange={(e) => setParams({ platform: e.currentTarget.value || null, page: null })}>
        <option value="">{t("Every platform")}</option>
        {#each KNOWN as p (p)}<option value={p}>{platformName(p)}</option>{/each}
      </select>
      <select class="select" aria-label={t("Installed from")} value={channel} onchange={(e) => setParams({ channel: e.currentTarget.value || null, page: null })}>
        <option value="">{t("Every way of installing")}</option>
        {#each CHANNELS as c (c)}<option value={c}>{channelName(c)}</option>{/each}
      </select>
      <div class="chips" role="group" aria-label={t("In more than one place")}>
        <button type="button" class={["chip", multiPlatform && "on"]} aria-pressed={multiPlatform}
          onclick={() => setParams({ multi_platform: multiPlatform ? null : 1, page: null })}>
          <MonitorSmartphone class="icon" aria-hidden="true" />{t("More than one platform")}
        </button>
        <button type="button" class={["chip", multiChannel && "on"]} aria-pressed={multiChannel}
          title={t("Two ways or more: the Microsoft Store and the installer (.msi), for example")}
          onclick={() => setParams({ multi_channel: multiChannel ? null : 1, page: null })}>
          <PackagePlus class="icon" aria-hidden="true" />{t("Installed more than one way")}
        </button>
      </div>
    </div>
    {#if list.data}
      <WhoList d={list.data} {q} {filtered} {pageNo} stale={list.isPlaceholderData} onPage={toPage} onClear={clear}
        {sort} onSort={(v) => setParams({ sort: v === "last_seen" ? null : v, page: null })} />
    {:else if list.isError}
      <Card><ErrorPage error={list.error} onRetry={() => void list.refetch()} /></Card>
    {:else}
      <div class="skeleton tall" aria-busy="true" aria-label={t("Loading…")}></div>
    {/if}
  {/if}
</section>
